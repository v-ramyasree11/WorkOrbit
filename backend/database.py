from sqlalchemy import JSON, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker
from config import DATABASE_URL, stamp

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
Session = sessionmaker(engine, expire_on_commit=False)

def get_db():
    with Session() as db:
        yield db

class Base(DeclarativeBase):
    pass

def pk():
    return mapped_column(primary_key=True)

class User(Base):
    __tablename__ = "users"
    id: Mapped[str] = pk()
    name: Mapped[str]
    email: Mapped[str] = mapped_column(unique=True)
    role: Mapped[str]
    title: Mapped[str]
    initials: Mapped[str]
    created_at: Mapped[str] = mapped_column(default=stamp)

class Commitment(Base):
    __tablename__ = "commitments"
    id: Mapped[int] = pk()
    created_by: Mapped[str]
    original_text: Mapped[str]
    created_at: Mapped[str] = mapped_column(default=stamp)

class Draft(Base):
    """One extracted item awaiting manager review."""
    __tablename__ = "commitment_drafts"
    id: Mapped[int] = pk()
    commitment_id: Mapped[int]
    data: Mapped[dict] = mapped_column(JSON)
    review: Mapped[str] = mapped_column(default="Awaiting review")

class Task(Base):
    __tablename__ = "tasks"
    __table_args__ = {"sqlite_autoincrement": True}  # deleted IDs are never reused
    id: Mapped[int] = pk()
    commitment_id: Mapped[int | None]
    title: Mapped[str]
    description: Mapped[str] = mapped_column(default="")
    assigned_to: Mapped[str]
    created_by: Mapped[str]
    deadline: Mapped[str]
    deadline_time: Mapped[str]
    priority: Mapped[str]
    status: Mapped[str]
    expected_outcome: Mapped[str | None]
    completed_at: Mapped[str | None]
    created_at: Mapped[str] = mapped_column(default=stamp)
    updated_at: Mapped[str] = mapped_column(default=stamp, onupdate=stamp)

class Notification(Base):
    __tablename__ = "notifications"
    id: Mapped[int] = pk()
    task_id: Mapped[int]
    recipient_id: Mapped[str]
    notification_type: Mapped[str]
    title: Mapped[str]
    message: Mapped[str]
    is_read: Mapped[bool] = mapped_column(default=False)
    event_key: Mapped[str] = mapped_column(unique=True)
    created_at: Mapped[str] = mapped_column(default=stamp)

class ActivityLog(Base):
    __tablename__ = "activity_logs"
    id: Mapped[int] = pk()
    task_id: Mapped[int | None]
    user_id: Mapped[str]
    action: Mapped[str]
    details: Mapped[str]
    created_at: Mapped[str] = mapped_column(default=stamp)

class Setting(Base):
    __tablename__ = "settings"
    id: Mapped[int] = pk()
    data: Mapped[dict] = mapped_column(JSON)
