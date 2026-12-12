import {
  CheckCircle2,
  Plus,
  Pencil,
  Sparkles,
  Clock3,
  TriangleAlert,
  Trash2,
  X,
  Search,
  History,
  ArrowUpRight,
} from "lucide-react";
import { useWorkOrbit } from "../../contexts/workorbit";
import { PageHeading, EmptyState, Avatar, timestampLabel } from "./shared";
const labels: Record<string, string> = {
  created: "Task created",
  assigned: "Task assigned",
  extracted: "Commitment extracted",
  approved: "Commitment approved",
  updated: "Task updated",
  completed: "Task completed",
  reminder: "Deadline reminder",
  escalation: "Manager escalation",
  deleted: "Task deleted",
  rejected: "Commitment rejected",
};
export function ActivityWorkspace({
  filter,
  q,
  onSearch,
}: {
  filter: string;
  q: string;
  onSearch: (next: { filter?: string; q?: string }) => void;
}) {
  const { state, setEditor } = useWorkOrbit();
  const activities = state.activities
    .filter(
      (a) =>
        (state.role === "Manager" ||
          state.tasks.some((t) => t.id === a.taskId && t.assignee === state.employeeId)) &&
        (!filter || a.type === filter) &&
        (!q || `${a.actor} ${a.description} ${a.taskId}`.toLowerCase().includes(q.toLowerCase())),
    )
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  return (
    <>
      <PageHeading
        title="A clear trail of progress."
        description="Every assignment, decision, and completed commitment. Accounted for."
      />
      <section className="panel activity-workspace">
        <div className="filter-bar">
          <div className="table-search">
            <Search size={16} />
            <input
              aria-label="Search activity"
              placeholder="Search activity..."
              value={q}
              onChange={(e) => onSearch({ q: e.target.value, filter })}
            />
          </div>
          <select
            aria-label="Activity type"
            value={filter}
            onChange={(e) => onSearch({ filter: e.target.value, q })}
          >
            <option value="">All activity types</option>
            {Object.entries(labels).map(([key, value]) => (
              <option value={key} key={key}>
                {value}
              </option>
            ))}
          </select>
          <span className="activity-count">{activities.length} events</span>
        </div>
        <div className="activity-history-list">
          {activities.length ? (
            activities.map((a, i) => {
              const Icon =
                a.type === "completed" || a.type === "approved"
                  ? CheckCircle2
                  : a.type === "extracted"
                    ? Sparkles
                    : a.type === "updated"
                      ? Pencil
                      : a.type === "reminder"
                        ? Clock3
                        : a.type === "escalation"
                          ? TriangleAlert
                          : a.type === "deleted"
                            ? Trash2
                            : a.type === "rejected"
                              ? X
                              : Plus;
              const task = state.tasks.find((t) => t.id === a.taskId);
              const date = new Date(a.timestamp).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              });
              const previous = activities[i - 1];
              const showDate =
                !previous ||
                new Date(previous.timestamp).toDateString() !==
                  new Date(a.timestamp).toDateString();
              return (
                <div key={a.id}>
                  {showDate && <h2 className="activity-date-heading">{date}</h2>}
                  <article className="history-event">
                    <span
                      className={`event-icon ${a.type === "completed" || a.type === "approved" ? "event-success" : a.type === "reminder" || a.type === "escalation" ? "event-warning" : "event-primary"}`}
                    >
                      <Icon size={16} />
                    </span>
                    <div className="history-event-content">
                      <div>
                        <span className="activity-type-label">{labels[a.type]}</span>
                        <span>{timestampLabel(a.timestamp)}</span>
                      </div>
                      <p>
                        <strong>{a.actor}</strong> {a.description}
                      </p>
                      <div className="history-actor">
                        <Avatar name={a.actor} small />
                        <span>{a.actor}</span>
                        {a.taskId && (
                          <>
                            <span>·</span>
                            {task ? (
                              <button onClick={() => setEditor(task)}>
                                {a.taskId}
                                <ArrowUpRight size={12} />
                              </button>
                            ) : (
                              <span>{a.taskId} · removed</span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                </div>
              );
            })
          ) : (
            <EmptyState
              title="No matching activity"
              description="Try another filter, or create and update a task to start the timeline."
            />
          )}
        </div>
      </section>
      <div className="local-info">
        <History size={15} />
        This timeline records actions in your workspace.
      </div>
    </>
  );
}
