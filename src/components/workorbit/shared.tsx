import type { ReactNode } from "react";
import { ArrowUpRight, CheckCircle2, Clock3, ListTodo, TriangleAlert, SearchX } from "lucide-react";
import type { Task, Priority, TaskStatus } from "../../types/workorbit";
import { taskStats } from "../../services/demo-engine";
export function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  return (
    <span
      className={`avatar ${name === "Priya" ? "avatar-secondary" : name === "Rahul" ? "avatar-primary" : "avatar-manager"} ${small ? "avatar-small" : ""}`}
    >
      {name === "Manager"
        ? "MK"
        : name.slice(0, 1) + (name === "Priya" ? "S" : name === "Rahul" ? "K" : "")}
    </span>
  );
}
export function Badge({ value }: { value: Priority | TaskStatus | string }) {
  const kind =
    value === "Completed" || value === "Approved"
      ? "success"
      : value === "In Progress"
        ? "progress"
        : value === "Urgent" || value === "Overdue"
          ? "danger"
          : value === "High" || value === "Pending" || value === "Awaiting review"
            ? "warning"
            : value === "Medium"
              ? "medium"
              : "neutral";
  return (
    <span className={`badge badge-${kind}`}>
      <span className="badge-dot" />
      {value}
    </span>
  );
}
export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function EmptyState({
  title = "Nothing here yet",
  description = "Your workspace activity will appear here.",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <SearchX size={30} />
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function SummaryCards({ tasks }: { tasks: Task[] }) {
  const stats = taskStats(tasks);
  const cards = [
    {
      title: "Total tasks",
      value: stats.total,
      icon: ListTodo,
      tone: "primary",
      context: `${stats.inProgress} currently in progress`,
    },
    {
      title: "Completed tasks",
      value: stats.completed,
      icon: CheckCircle2,
      tone: "success",
      context: `${stats.rate}% completion rate`,
    },
    {
      title: "Pending tasks",
      value: stats.pending,
      icon: Clock3,
      tone: "warning",
      context: "Ready to get started",
    },
    {
      title: "Overdue tasks",
      value: stats.overdue,
      icon: TriangleAlert,
      tone: "danger",
      context: stats.overdue ? "Require your attention" : "Everything is on track",
    },
  ];
  return (
    <div className="summary-grid">
      {cards.map(({ title, value, icon: Icon, tone, context }) => (
        <div className="summary-card" key={title}>
          <div className="summary-label">
            <span>{title}</span>
            <span className={`stat-icon tone-${tone}`}>
              <Icon size={18} />
            </span>
          </div>
          <strong>{value.toString().padStart(2, "0")}</strong>
          <div className="summary-context">
            {tone === "success" ? (
              <ArrowUpRight size={14} />
            ) : (
              <span className={`tiny-dot tone-${tone}`} />
            )}
            <span>{context}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
export function dateLabel(date: string) {
  if (!date) return "Not set";
  return new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}
export function timestampLabel(date: string) {
  return new Date(date).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
