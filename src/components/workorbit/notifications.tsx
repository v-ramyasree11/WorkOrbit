import {
  Bell,
  CheckCheck,
  Clock3,
  TriangleAlert,
  UserPlus,
  CheckCircle2,
  ArrowUpRight,
  Check,
  Filter,
  Undo2,
} from "lucide-react";
import { useWorkOrbit } from "../../contexts/workorbit";
import { PageHeading, EmptyState, timestampLabel } from "./shared";
import { toast } from "sonner";
export function NotificationsWorkspace({
  filter,
  onFilter,
}: {
  filter: string;
  onFilter: (value: string) => void;
}) {
  const { state, dispatch, setEditor } = useWorkOrbit();
  const all = state.notifications.filter(
    (n) => state.role === "Manager" || n.recipient === state.employeeId,
  );
  const unread = all.filter((n) => !n.read).length;
  const visible = all.filter(
    (n) => !filter || (filter === "unread" ? !n.read : n.category === filter),
  );
  return (
    <>
      <PageHeading
        title="Stay in the loop."
        description="The right update, at the right time. Keep every commitment on your radar."
        action={
          <button
            className="button-secondary"
            disabled={!unread}
            onClick={() => {
              dispatch({ type: "read" });
              toast.success("All notifications marked as read");
            }}
          >
            <CheckCheck size={16} />
            Mark all as read
          </button>
        }
      />
      <div className="notification-summary">
        <span className="notification-summary-icon">
          <Bell size={23} />
        </span>
        <div>
          <strong>
            {unread} unread {unread === 1 ? "notification" : "notifications"}
          </strong>
          <p>Deadline reminders, task updates, and the things that need your attention.</p>
        </div>
        <span className="demo-label">IN-APP ONLY</span>
      </div>
      <section className="panel">
        <div className="notification-tabs" role="tablist" aria-label="Notification filters">
          {[
            { value: "", label: "All updates" },
            { value: "unread", label: "Unread" },
            { value: "Reminder", label: "Reminders" },
            { value: "Overdue", label: "Overdue" },
            { value: "Assignment", label: "Assignments" },
            { value: "Escalation", label: "Escalations" },
            { value: "Completion", label: "Completed" },
          ].map((f) => (
            <button
              role="tab"
              aria-selected={filter === f.value}
              className={filter === f.value ? "selected" : ""}
              key={f.value}
              onClick={() => onFilter(f.value)}
            >
              {f.label}
              {f.value === "unread" && <span>{unread}</span>}
            </button>
          ))}
        </div>
        {visible.length ? (
          visible.map((n) => {
            const Icon =
              n.category === "Reminder"
                ? Clock3
                : n.category === "Overdue" || n.category === "Escalation"
                  ? TriangleAlert
                  : n.category === "Assignment"
                    ? UserPlus
                    : CheckCircle2;
            const task = state.tasks.find(
              (t) =>
                t.id === n.taskId && (state.role === "Manager" || t.assignee === state.employeeId),
            );
            return (
              <article
                key={n.id}
                className={`notification-row ${!n.read ? "notification-unread" : ""}`}
              >
                <span
                  className={`notification-category ${n.category === "Completion" ? "tone-success" : n.category === "Overdue" || n.category === "Escalation" ? "tone-danger" : n.category === "Reminder" ? "tone-warning" : "tone-primary"}`}
                >
                  <Icon size={18} />
                </span>
                <div className="notification-content">
                  <h3>
                    {n.title}
                    {!n.read && <span className="unread-dot" />}
                  </h3>
                  <p>{n.message}</p>
                  <span>
                    {timestampLabel(n.timestamp)}
                    <span>·</span>
                    {n.category} update
                  </span>
                </div>
                <div className="notification-actions">
                  {task && (
                    <button
                      className="icon-button"
                      aria-label={`Open task for ${n.title}`}
                      onClick={() => setEditor(task)}
                    >
                      <ArrowUpRight size={17} />
                    </button>
                  )}
                  {!n.read ? (
                    <button
                      className="icon-button"
                      aria-label={`Mark ${n.title} as read`}
                      onClick={() => dispatch({ type: "read", id: n.id })}
                    >
                      <Check size={17} />
                    </button>
                  ) : (
                    <button
                      className="icon-button"
                      aria-label={`Mark ${n.title} as unread`}
                      onClick={() => dispatch({ type: "unread", id: n.id })}
                    >
                      <Undo2 size={17} />
                    </button>
                  )}
                </div>
              </article>
            );
          })
        ) : (
          <EmptyState
            title="You’re all caught up"
            description="No notifications match this view. New demo task updates will appear here."
          />
        )}
      </section>
      <div className="local-info">
        <Bell size={15} />
        These are in-app notifications. No email, SMS, WhatsApp, or push messages are sent.
      </div>
    </>
  );
}
