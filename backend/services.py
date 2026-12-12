from datetime import datetime, timedelta
from sqlalchemy import select
import config
from database import ActivityLog, Notification, Setting, Task, User
from schemas import SettingsIn

def settings(db) -> dict:
    row = db.get(Setting, 1)
    return row.data if row else SettingsIn().model_dump()

def log(db, task_id, user_id, action, details):
    db.add(ActivityLog(task_id=task_id, user_id=user_id, action=action, details=details))

def notify(db, task, recipient, kind, title, message, key) -> bool:
    if db.scalar(select(Notification.id).where(Notification.event_key == key)):
        return False
    db.add(Notification(task_id=task.id, recipient_id=recipient, notification_type=kind,
                        title=title, message=message, event_key=key))
    db.flush()
    return True

def due(task) -> datetime:
    return datetime.fromisoformat(f"{task.deadline}T{task.deadline_time}")

def overdue(task, at=None) -> bool:
    return task.status != "Completed" and due(task) < (at or config.now())

def stats(tasks) -> dict:
    done = sum(t.status == "Completed" for t in tasks)
    return {"total": len(tasks), "completed": done,
            "pending": sum(t.status == "Pending" for t in tasks),
            "inProgress": sum(t.status == "In Progress" for t in tasks),
            "overdue": sum(overdue(t) for t in tasks),
            "rate": round(done * 100 / len(tasks)) if tasks else 0}

def run_automation(db, now=None) -> dict:
    at = now or config.now()
    result = {"reminders_sent": 0, "overdue_notifications": 0, "escalations_sent": 0, "errors": []}
    prefs = settings(db)
    managers = db.scalars(select(User.id).where(User.role == "Manager")).all()
    for task in db.scalars(select(Task).where(Task.status != "Completed")).all():
        try:
            left = due(task) - at
            key = f"{task.id}:{task.deadline}T{task.deadline_time}"
            info = f"{task.title} · Due {task.deadline} {task.deadline_time}"

            def send(recipient, kind, title, counter, action):
                if notify(db, task, recipient, kind, title, info, f"{kind}:{key}:{recipient}"):
                    result[counter] += 1
                    log(db, task.id, "system", action, f"{title}: “{task.title}”")

            if timedelta(0) < left <= timedelta(minutes=config.REMINDER_MINUTES) and prefs["reminders"]:
                send(task.assigned_to, "Reminder", "A deadline is approaching", "reminders_sent", "reminder")
            if left < timedelta(0):
                send(task.assigned_to, "Overdue", "A task is overdue", "overdue_notifications", "reminder")
            if left <= -timedelta(minutes=config.ESCALATE_MINUTES):
                for manager in managers:
                    send(manager, "Escalation", "Manager attention needed", "escalations_sent", "escalation")
            db.commit()
        except Exception as exc:  # one bad row must not stop the others
            db.rollback()
            result["errors"].append(f"Task {task.id}: {exc}")
    return result
