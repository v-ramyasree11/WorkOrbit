"""Demo data. Runs at startup but only fills an empty database."""
from datetime import timedelta
from sqlalchemy import select
import config
from database import Task, User

USERS = [("manager", "Manager", "Manager", "Workspace administrator", "MK"),
         ("rahul", "Rahul", "Employee", "Product designer", "RK"),
         ("priya", "Priya", "Employee", "Software engineer", "PS")]
# title, assignee, minutes from now, priority, status
TASKS = [("Payment gateway integration", "rahul", 45, "High", "In Progress"),
         ("API testing", "priya", 1440, "Medium", "Pending"),
         ("Client demo slides", "rahul", -120, "Urgent", "Pending"),
         ("Review API documentation", "priya", -15, "Low", "In Progress"),
         ("Publish release notes", "priya", -1440, "Low", "Completed"),
         ("Design mobile navigation", "rahul", 4320, "Medium", "Pending")]

def seed(db):
    if db.scalar(select(User.id).limit(1)):
        return
    db.add_all(User(id=i, name=n, role=r, title=t, initials=x, email=f"{i}@workorbit.demo")
               for i, n, r, t, x in USERS)
    for title, owner, minutes, priority, status in TASKS:
        at = config.now() + timedelta(minutes=minutes)
        db.add(Task(title=title, description=f"Demo task: {title}.", assigned_to=owner,
                    created_by="manager", deadline=str(at.date()), deadline_time=f"{at:%H:%M}",
                    priority=priority, status=status,
                    completed_at=config.stamp() if status == "Completed" else None))
    db.commit()
