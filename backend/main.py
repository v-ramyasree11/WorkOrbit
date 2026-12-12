from contextlib import asynccontextmanager
from datetime import timedelta
from uuid import uuid4
from apscheduler.schedulers.background import BackgroundScheduler
from fastapi import Depends, FastAPI, Header, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import delete, select, update
import ai
import config
import services as svc
from database import (ActivityLog, Base, Commitment, Draft, Notification, Session, Setting, Task,
                      User, engine, get_db)
from schemas import DraftPatch, EmployeeIn, ExtractIn, SettingsIn, StatusIn, TaskIn, TaskPatch
from seed import seed

def scheduled():
    with Session() as db:
        svc.run_automation(db)

@asynccontextmanager
async def lifespan(_):
    Base.metadata.create_all(engine)
    with Session() as db:
        seed(db)
    scheduler = BackgroundScheduler(timezone=config.TZ)
    if config.SCHEDULER_ENABLED:
        scheduler.add_job(scheduled, "interval", minutes=5)
        scheduler.start()
    yield
    if scheduler.running:
        scheduler.shutdown(wait=False)

app = FastAPI(title="WorkOrbit API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=config.ORIGINS, allow_methods=["*"], allow_headers=["*"])

# Demo identity only, NOT authentication: the frontend sends X-User-Id (default: manager).
def current(x_user_id: str = Header("manager"), db=Depends(get_db)) -> User:
    user = db.get(User, x_user_id)
    if not user:
        raise HTTPException(401, "Unknown demo user.")
    return user

def manager(user=Depends(current)) -> User:
    if user.role != "Manager":
        raise HTTPException(403, "Only the manager can do this.")
    return user

def task_out(t: Task) -> dict:
    return {"id": f"WO-{1000 + t.id}", "title": t.title, "description": t.description,
            "assignee": t.assigned_to, "createdAt": t.created_at[:10], "deadline": t.deadline,
            "deadlineTime": t.deadline_time, "priority": t.priority, "status": t.status,
            "expectedOutcome": t.expected_outcome, "completedAt": t.completed_at,
            "overdue": svc.overdue(t)}

def user_out(u: User) -> dict:
    return {k: getattr(u, k) for k in ("id", "name", "email", "role", "title", "initials")}

def find_task(db, task_id: str, user: User) -> Task:
    number = task_id.removeprefix("WO-")
    task = db.get(Task, int(number) - 1000) if number.isdigit() and len(number) < 12 else None
    if not task or (user.role != "Manager" and task.assigned_to != user.id):
        raise HTTPException(404, "Task not found.")
    return task

def visible_tasks(db, user):
    query = select(Task).order_by(Task.id.desc())
    if user.role != "Manager":
        query = query.where(Task.assigned_to == user.id)
    return db.scalars(query).all()

def check_employee(db, user_id):
    found = db.get(User, user_id)
    if not found or found.role != "Employee":
        raise HTTPException(422, "Assignee must be an existing employee.")

@app.get("/api/health")
def health():
    return {"status": "ok", "aiMode": "llm" if ai.llm_enabled() else "demo_fallback",
            "time": config.stamp()}

@app.get("/api/employees")
def employees(db=Depends(get_db)):
    return [user_out(u) for u in db.scalars(select(User))]
@app.post("/api/employees", status_code=201)
def create_employee(body: EmployeeIn, user=Depends(manager), db=Depends(get_db)):
    name = body.name.strip()
    email = body.email.strip().lower()
    title = body.title.strip()

    if len(name) < 2 or len(title) < 2:
        raise HTTPException(422, "Name and job title must contain at least 2 characters.")

    existing = db.scalar(select(User).where(User.email == email))
    if existing:
        raise HTTPException(409, "An employee with this email already exists.")

    employee = User(
        id="emp_" + uuid4().hex[:8],
        name=name,
        email=email,
        role="Employee",
        title=title,
        initials="".join(part[0] for part in name.split()[:2]).upper(),
    )

    db.add(employee)
    db.commit()
    db.refresh(employee)

    return user_out(employee)
@app.get("/api/employees/{employee_id}")
def employee(employee_id: str, db=Depends(get_db)):
    found = db.get(User, employee_id)
    if not found:
        raise HTTPException(404, "Employee not found.")
    return user_out(found)

def draft_out(d: Draft) -> dict:
    data = d.data
    missing = [k for k in ("assignee", "deadline", "priority") if not data.get(k)]
    return {**data, "id": str(d.id), "review": d.review, "missingFields": missing,
            "missing": f"Please confirm: {', '.join(missing)}" if missing else ""}

@app.post("/api/ai/extract")
def extract(body: ExtractIn, user=Depends(manager), db=Depends(get_db)):
    ref = body.referenceDatetime or config.now()
    if ref.tzinfo:
        ref = ref.astimezone(config.TZ).replace(tzinfo=None)
    names = {u.name: u.id for u in db.scalars(select(User).where(User.role == "Employee"))}
    try:
        source, items, warnings = ai.extract(body.notes, names, ref)
    except ai.AIError as exc:
        raise HTTPException(502, str(exc))
    meeting = Commitment(created_by=user.id, original_text=body.notes)
    db.add(meeting)
    db.flush()
    drafts = [Draft(commitment_id=meeting.id, data=i) for i in items]
    db.add_all(drafts)
    svc.log(db, None, user.id, "extracted", f"extracted {len(drafts)} commitments ({source})")
    db.commit()
    return {"source": source, "warnings": warnings, "commitments": [draft_out(d) for d in drafts]}

@app.get("/api/commitments", dependencies=[Depends(manager)])
def commitments(db=Depends(get_db)):
    return [draft_out(d) for d in db.scalars(select(Draft).order_by(Draft.id.desc()).limit(50))]

@app.patch("/api/commitments/{draft_id}")
def edit_draft(draft_id: int, body: DraftPatch, user=Depends(manager), db=Depends(get_db)):
    draft = db.get(Draft, draft_id)
    if not draft or draft.review != "Awaiting review":
        raise HTTPException(409, "This commitment is missing or already reviewed.")
    changes = body.model_dump(exclude_none=True)
    review = changes.pop("review", None)
    if "deadlineTime" in changes:
        changes["timeDefaulted"] = False
    draft.data = {**draft.data, **changes}
    if review:
        draft.review = review
        svc.log(db, None, user.id, "rejected", f"rejected “{draft.data['title']}”")
    db.commit()
    return draft_out(draft)

@app.get("/api/tasks")
def tasks(status: str = "", priority: str = "", employee: str = "", q: str = "",
          user=Depends(current), db=Depends(get_db)):
    return [task_out(t) for t in visible_tasks(db, user)
            if (not status or t.status == status) and (not priority or t.priority == priority)
            and (not employee or t.assigned_to == employee) and q.lower() in t.title.lower()]

@app.get("/api/tasks/{task_id}")
def get_task(task_id: str, user=Depends(current), db=Depends(get_db)):
    return task_out(find_task(db, task_id, user))

@app.post("/api/tasks", status_code=201)
def create_task(body: TaskIn, user=Depends(manager), db=Depends(get_db)):
    check_employee(db, body.assignee)
    draft = None
    if body.draftId:
        draft = db.get(Draft, int(body.draftId)) if body.draftId.isdigit() else None
        if not draft:
            raise HTTPException(404, "Commitment not found.")
        claimed = db.execute(update(Draft).where(Draft.id == draft.id, Draft.review == "Awaiting review")
                             .values(review="Approved"))
        if claimed.rowcount != 1:
            raise HTTPException(409, "This commitment was already reviewed.")
    task = Task(commitment_id=draft.commitment_id if draft else None, title=body.title,
                description=body.description, assigned_to=body.assignee, created_by=user.id,
                deadline=body.deadline, deadline_time=body.deadlineTime, priority=body.priority,
                status=body.status, expected_outcome=body.expectedOutcome,
                completed_at=config.stamp() if body.status == "Completed" else None)
    db.add(task)
    db.flush()
    action = "approved" if draft else "created"
    svc.log(db, task.id, user.id, action, f"{action} “{task.title}”")
    if svc.settings(db)["assignments"]:
        svc.notify(db, task, task.assigned_to, "Assignment", "New task assigned", task.title,
                   f"assign:{task.id}:{task.assigned_to}")
    db.commit()
    return task_out(task)

def apply(db, task: Task, changes: dict, user: User) -> dict:
    old_status, old_owner = task.status, task.assigned_to
    names = {"assignee": "assigned_to", "deadlineTime": "deadline_time",
             "expectedOutcome": "expected_outcome"}
    for key, value in changes.items():
        setattr(task, names.get(key, key), value)
    done = task.status == "Completed" and old_status != "Completed"
    if done:
        task.completed_at = config.stamp()
    elif task.status != "Completed":
        task.completed_at = None
    action = "completed" if done else "updated"
    svc.log(db, task.id, user.id, action, f"{action} “{task.title}”")
    prefs, event = svc.settings(db), f"{task.id}:{config.now().isoformat()}"
    if done and prefs["completions"]:
        for m in db.scalars(select(User.id).where(User.role == "Manager")).all():
            svc.notify(db, task, m, "Completion", "Task completed", task.title, f"done:{event}:{m}")
    elif task.assigned_to != old_owner and prefs["assignments"]:
        svc.notify(db, task, task.assigned_to, "Assignment", "New task assigned", task.title,
                   f"assign:{event}")
    db.commit()
    return task_out(task)

@app.patch("/api/tasks/{task_id}")
def edit_task(task_id: str, body: TaskPatch, user=Depends(manager), db=Depends(get_db)):
    changes = body.model_dump(exclude_none=True)
    if "assignee" in changes:
        check_employee(db, changes["assignee"])
    return apply(db, find_task(db, task_id, user), changes, user)

@app.patch("/api/tasks/{task_id}/status")
def set_status(task_id: str, body: StatusIn, user=Depends(current), db=Depends(get_db)):
    return apply(db, find_task(db, task_id, user), {"status": body.status}, user)

@app.delete("/api/tasks/{task_id}", status_code=204)
def remove_task(task_id: str, user=Depends(manager), db=Depends(get_db)):
    task = find_task(db, task_id, user)
    svc.log(db, task.id, user.id, "deleted", f"deleted “{task.title}”")
    db.execute(delete(Notification).where(Notification.task_id == task.id))
    db.delete(task)
    db.commit()
    return Response(status_code=204)

def my_notes(user):
    query = select(Notification)
    return query if user.role == "Manager" else query.where(Notification.recipient_id == user.id)

def note_out(n: Notification) -> dict:
    return {"id": str(n.id), "title": n.title, "message": n.message, "category": n.notification_type,
            "timestamp": n.created_at, "read": n.is_read, "recipient": n.recipient_id,
            "taskId": f"WO-{1000 + n.task_id}"}

@app.get("/api/notifications")
def notifications(user=Depends(current), db=Depends(get_db)):
    return [note_out(n) for n in db.scalars(my_notes(user).order_by(Notification.id.desc()))]

@app.patch("/api/notifications/read-all", status_code=204)
def read_all(user=Depends(current), db=Depends(get_db)):
    for n in db.scalars(my_notes(user)):
        n.is_read = True
    db.commit()
    return Response(status_code=204)

@app.patch("/api/notifications/{notification_id}/{state}")
def mark(notification_id: int, state: str, user=Depends(current), db=Depends(get_db)):
    n = db.scalar(my_notes(user).where(Notification.id == notification_id))
    if not n or state not in ("read", "unread"):
        raise HTTPException(404, "Notification not found.")
    n.is_read = state == "read"
    db.commit()
    return note_out(n)

@app.get("/api/dashboard/metrics")
def metrics(user=Depends(current), db=Depends(get_db)):
    items = visible_tasks(db, user)
    today = config.now().date()
    trend = [{"date": str(day), "completed": sum(bool(t.completed_at) and t.completed_at[:10] <= str(day)
                                                 for t in items)}
             for day in (today - timedelta(days=i) for i in range(11, -1, -1))]
    return {**svc.stats(items), "today": str(today), "trend": trend}

@app.get("/api/dashboard/team-progress")
def team(user=Depends(current), db=Depends(get_db)):
    items = visible_tasks(db, user)
    query = select(User).where(User.role == "Employee")
    if user.role != "Manager":
        query = query.where(User.id == user.id)
    return [{**user_out(u), **svc.stats([t for t in items if t.assigned_to == u.id])}
            for u in db.scalars(query)]

@app.post("/api/ai/briefing")
def daily_briefing(user=Depends(manager), db=Depends(get_db)):
    items = visible_tasks(db, user)
    s = svc.stats(items)
    late = ", ".join(f"{t.title} ({t.assigned_to})" for t in items if svc.overdue(t)) or "none"
    facts = (f"{s['completed']} of {s['total']} tasks completed; {s['inProgress']} in progress; "
             f"{s['pending']} pending; {s['overdue']} overdue. Overdue: {late}.")
    try:
        source, text = ai.briefing(facts)
    except ai.AIError as exc:
        raise HTTPException(502, str(exc))
    return {"source": source, "briefing": text}

@app.post("/api/automation/run", dependencies=[Depends(manager)])
def automation(db=Depends(get_db)):
    return svc.run_automation(db)

@app.get("/api/activity")
def activity(user=Depends(current), db=Depends(get_db)):
    names = {u.id: u.name for u in db.scalars(select(User))}
    own = {t.id for t in visible_tasks(db, user)}
    rows = db.scalars(select(ActivityLog).order_by(ActivityLog.id.desc()).limit(200))
    return [{"id": str(a.id), "description": a.details, "actor": names.get(a.user_id, "WorkOrbit"),
             "taskId": f"WO-{1000 + a.task_id}" if a.task_id else "", "timestamp": a.created_at,
             "type": a.action} for a in rows if user.role == "Manager" or a.task_id in own]

@app.get("/api/settings")
def get_settings(db=Depends(get_db)):
    return svc.settings(db)

@app.put("/api/settings", dependencies=[Depends(manager)])
def put_settings(body: SettingsIn, db=Depends(get_db)):
    db.merge(Setting(id=1, data=body.model_dump()))
    db.commit()
    return body
