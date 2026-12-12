from datetime import date, datetime
from typing import Annotated, Literal
from pydantic import AfterValidator, BaseModel, Field, StringConstraints

Priority = Literal["Low", "Medium", "High", "Urgent"]
Status = Literal["Pending", "In Progress", "Completed"]

def _date(v: str) -> str:
    date.fromisoformat(v)
    return v

def _time(v: str) -> str:
    datetime.strptime(v, "%H:%M")
    return v

Day = Annotated[str, StringConstraints(pattern=r"^\d{4}-\d{2}-\d{2}$"), AfterValidator(_date)]
Clock = Annotated[str, StringConstraints(pattern=r"^\d{2}:\d{2}$"), AfterValidator(_time)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
class EmployeeIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=150)
    title: str = Field(min_length=2, max_length=100) 
class TaskIn(BaseModel):
    title: Title
    description: str = ""
    assignee: str
    deadline: Day
    deadlineTime: Clock = "18:00"
    priority: Priority
    status: Status = "Pending"
    expectedOutcome: str | None = None
    draftId: str | None = None

class TaskPatch(BaseModel):
    title: Title | None = None
    description: str | None = None
    assignee: str | None = None
    deadline: Day | None = None
    deadlineTime: Clock | None = None
    priority: Priority | None = None
    status: Status | None = None
    expectedOutcome: str | None = None

class StatusIn(BaseModel):
    status: Status

class ExtractIn(BaseModel):
    notes: str = Field(min_length=1, max_length=20000)
    referenceDatetime: datetime | None = None

class DraftPatch(BaseModel):
    title: Title | None = None
    description: str | None = None
    assignee: str | None = None
    deadline: str | None = None
    deadlineTime: str | None = None
    priority: str | None = None
    review: Literal["Rejected"] | None = None

class SettingsIn(BaseModel):
    profileName: str = "Manager"
    profileEmail: str = "manager@workorbit.demo"
    workspace: str = "WorkOrbit Workspace"
    reminders: bool = True
    assignments: bool = True
    completions: bool = True
    compact: bool = False
