import os
import tempfile

os.environ.update(DATABASE_URL=f"sqlite:///{tempfile.mkdtemp()}/test.db", LLM_API_KEY="",
                  SCHEDULER_ENABLED="false")

from datetime import datetime, timedelta
import pytest
from fastapi.testclient import TestClient
import config
from database import Base, engine
from main import app

RAHUL = {"X-User-Id": "rahul"}

@pytest.fixture
def client():
    Base.metadata.drop_all(engine)
    with TestClient(app) as c:
        yield c

def task(**extra):
    return {"title": "Ship it", "assignee": "rahul", "priority": "High",
            "deadline": str(config.now().date() + timedelta(days=2)), **extra}

def extract(client, notes):
    return client.post("/api/ai/extract", json={"notes": notes,
                       "referenceDatetime": "2026-12-12T10:00:00"}).json()

def test_health_and_employees(client):
    assert client.get("/api/health").json()["status"] == "ok"
    assert len(client.get("/api/employees").json()) == 3

def test_task_lifecycle(client):
    created = client.post("/api/tasks", json=task())
    assert created.status_code == 201
    url = f"/api/tasks/{created.json()['id']}"
    assert client.get(url).json()["title"] == "Ship it"
    done = client.patch(f"{url}/status", json={"status": "Completed"}, headers=RAHUL).json()
    assert done["completedAt"]
    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404

def test_permissions_and_validation(client):
    assert client.post("/api/tasks", json=task(), headers=RAHUL).status_code == 403
    assert client.post("/api/tasks", json=task(assignee="nobody")).status_code == 422
    assert client.post("/api/tasks", json=task(deadline="2026-02-30")).status_code == 422
    assert client.get("/api/tasks/WO-1002", headers=RAHUL).status_code == 404

def test_fallback_extraction_and_approval(client):
    result = extract(client, "Rahul must complete payment gateway integration by today at 3 PM. "
                     "It is high priority because the client demo is scheduled for tomorrow. "
                     "Priya must complete API testing by tomorrow at 12 PM.")
    assert result["source"] == "demo_fallback"
    a, b = result["commitments"]
    assert (a["assignee"], a["deadline"], a["deadlineTime"], a["priority"]) == (
        "rahul", "2026-12-12", "15:00", "High")
    assert (b["assignee"], b["deadline"], b["priority"]) == ("priya", "2026-12-13", "")
    assert len(client.get("/api/tasks").json()) == 6  # nothing saved before approval
    body = task(draftId=a["id"])
    assert client.post("/api/tasks", json=body).status_code == 201
    assert client.post("/api/tasks", json=body).status_code == 409

def test_missing_details_are_not_invented(client):
    item = extract(client, "Kiran will update the checklist by February 30.")["commitments"][0]
    assert item["assignee"] == "" and item["deadline"] == ""
    assert {"assignee", "deadline", "priority"} <= set(item["missingFields"])

def test_automation_rules_and_no_duplicates(client):
    now = config.now()
    first = client.post("/api/automation/run").json()
    assert first == {"reminders_sent": 1, "overdue_notifications": 2, "escalations_sent": 1,
                     "errors": []}
    again = client.post("/api/automation/run").json()
    assert sum(v for k, v in again.items() if k != "errors") == 0
    notes = client.get("/api/notifications").json()
    assert all(n["taskId"] != "WO-1005" for n in notes)  # completed task is ignored
    n = notes[0]
    assert client.patch(f"/api/notifications/{n['id']}/read").json()["read"] is True

def test_completed_task_gets_no_reminder(client):
    client.patch("/api/tasks/WO-1001/status", json={"status": "Completed"})
    assert client.post("/api/automation/run").json()["reminders_sent"] == 0

def test_dashboard_briefing_and_activity(client):
    assert client.get("/api/dashboard/metrics").json()["total"] == 6
    assert len(client.get("/api/dashboard/team-progress").json()) == 2
    assert "6 tasks" in client.post("/api/ai/briefing").json()["briefing"]
    client.post("/api/automation/run")
    assert client.get("/api/activity").json()
    assert client.put("/api/settings", json={"reminders": False}).status_code == 200
