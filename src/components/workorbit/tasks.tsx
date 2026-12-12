import {
  Search,
  Plus,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  CheckCircle2,
  CalendarDays,
  Clock3,
  TriangleAlert,
  MoreHorizontal,
} from "lucide-react";
import { useWorkOrbit } from "../../contexts/workorbit";
import { Avatar, Badge, PageHeading, EmptyState, dateLabel } from "./shared";
import { isOverdue, taskStats } from "../../services/demo-engine";
import { TODAY } from "../../services/live";
export interface TaskSearch {
  q?: string | undefined;
  employee?: string | undefined;
  priority?: string | undefined;
  status?: string | undefined;
  deadline?: string | undefined;
  page?: number | undefined;
  sort?: string | undefined;
}
export function TasksWorkspace({
  mine = false,
  search,
  onSearch,
}: {
  mine?: boolean;
  search: TaskSearch;
  onSearch: (next: TaskSearch) => void;
}) {
  const { state, setEditor, dispatch } = useWorkOrbit();
  const manager = state.role === "Manager";
  const own = mine || !manager;
  const base = state.tasks.filter((t) => !own || t.assignee === state.employeeId);
  const stats = taskStats(base);
  const update = (next: TaskSearch) => onSearch({ ...search, ...next, page: next.page ?? 1 });
  const filtered = base
    .filter(
      (t) =>
        (!search.q ||
          `${t.title} ${t.id} ${t.description}`.toLowerCase().includes(search.q.toLowerCase())) &&
        (!search.employee || t.assignee === search.employee) &&
        (!search.priority || t.priority === search.priority) &&
        (!search.status || t.status === search.status) &&
        (!search.deadline ||
          (search.deadline === "overdue"
            ? isOverdue(t)
            : search.deadline === "today"
              ? t.deadline === TODAY && t.status !== "Completed"
              : t.deadline > TODAY && t.status !== "Completed")),
    )
    .sort((a, b) => (search.sort === "deadline" ? a.deadline.localeCompare(b.deadline) : 0));
  const page = Math.max(1, Math.min(search.page ?? 1, Math.ceil(filtered.length / 8) || 1));
  const items = filtered.slice((page - 1) * 8, page * 8);
  const hasFilters = Boolean(
    search.q || search.employee || search.priority || search.status || search.deadline,
  );
  return (
    <>
      <PageHeading
        title={own ? "My tasks" : "All tasks"}
        description={
          own
            ? "Your commitments, deadlines, and next steps. All in one place."
            : "Bring every commitment into focus. Assign, track, and move work forward."
        }
        action={
          <div className="heading-actions">
            {mine && manager && (
              <select
                aria-label="View employee tasks"
                value={state.employeeId}
                onChange={(e) => dispatch({ type: "employee", id: e.target.value })}
              >
                {state.employees
                  .filter((e) => e.role === "Employee")
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}’s tasks
                    </option>
                  ))}
              </select>
            )}
            {manager && !mine && (
              <button className="button-primary" onClick={() => setEditor("new")}>
                <Plus size={16} />
                Create task
              </button>
            )}
          </div>
        }
      />
      {own && (
        <div className="my-task-summary">
          {[
            { label: "Assigned tasks", value: base.length, icon: CheckCircle2 },
            {
              label: "Due today",
              value: base.filter((t) => t.deadline === TODAY && t.status !== "Completed").length,
              icon: CalendarDays,
            },
            { label: "Overdue", value: stats.overdue, icon: TriangleAlert },
            { label: "Completed", value: stats.completed, icon: CheckCircle2 },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label}>
              <Icon size={20} />
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
      )}
      <section className="panel tasks-panel">
        <div className="task-tabs" role="tablist" aria-label="Task status">
          {[
            { name: "All tasks", value: "", count: base.length },
            { name: "Pending", value: "Pending", count: stats.pending },
            { name: "In Progress", value: "In Progress", count: stats.inProgress },
            { name: "Completed", value: "Completed", count: stats.completed },
          ].map((t) => (
            <button
              role="tab"
              aria-selected={(search.status ?? "") === t.value}
              key={t.name}
              className={(search.status ?? "") === t.value ? "selected" : ""}
              onClick={() => update({ status: t.value })}
            >
              {t.name}
              <span>{t.count}</span>
            </button>
          ))}
        </div>
        <div className="filter-bar">
          <div className="table-search">
            <Search size={16} />
            <input
              aria-label="Search tasks"
              placeholder="Search title, ID or details..."
              value={search.q ?? ""}
              onChange={(e) => update({ q: e.target.value })}
            />
          </div>
          {!own && (
            <select
              aria-label="Filter by employee"
              value={search.employee ?? ""}
              onChange={(e) => update({ employee: e.target.value })}
            >
              <option value="">All employees</option>
              {state.employees
                .filter((e) => e.role === "Employee")
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
            </select>
          )}
          <select
            aria-label="Filter by priority"
            value={search.priority ?? ""}
            onChange={(e) => update({ priority: e.target.value })}
          >
            <option value="">All priorities</option>
            {["Low", "Medium", "High", "Urgent"].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <select
            aria-label="Filter by deadline"
            value={search.deadline ?? ""}
            onChange={(e) => update({ deadline: e.target.value })}
          >
            <option value="">Any deadline</option>
            <option value="today">Due today</option>
            <option value="upcoming">Upcoming</option>
            <option value="overdue">Overdue</option>
          </select>
          <button
            className={`icon-button sort-button ${search.sort === "deadline" ? "sort-active" : ""}`}
            aria-label="Sort by deadline"
            onClick={() => update({ sort: search.sort === "deadline" ? "" : "deadline" })}
          >
            <ArrowUpDown size={16} />
          </button>
          {hasFilters && (
            <button className="clear-filters" onClick={() => onSearch({})}>
              Clear filters
            </button>
          )}
        </div>
        <div className="table-scroll">
          <table className="tasks-table">
            <thead>
              <tr>
                <th>TASK / CREATED</th>
                {!own && <th>ASSIGNEE</th>}
                <th>DEADLINE</th>
                <th>PRIORITY</th>
                <th>STATUS</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.id}>
                  <td>
                    <button className="task-title-button" onClick={() => setEditor(t)}>
                      <strong>{t.title}</strong>
                      <small>
                        {t.id}
                        <span>·</span>
                        {dateLabel(t.createdAt)}
                      </small>
                    </button>
                  </td>
                  {!own && (
                    <td>
                      <div className="person-cell">
                        <Avatar
                          name={
                            state.employees.find((e) => e.id === t.assignee)?.name ?? "Employee"
                          }
                          small
                        />
                        <span>{state.employees.find((e) => e.id === t.assignee)?.name}</span>
                      </div>
                    </td>
                  )}
                  <td>
                    <span className={isOverdue(t) ? "overdue-text" : "task-date"}>
                      {isOverdue(t) && <TriangleAlert size={12} />} {dateLabel(t.deadline)}
                    </span>
                  </td>
                  <td>
                    <Badge value={t.priority} />
                  </td>
                  <td>
                    <Badge value={t.status} />
                  </td>
                  <td>
                    <button
                      className="icon-button"
                      aria-label={`View task ${t.id}`}
                      onClick={() => setEditor(t)}
                    >
                      <MoreHorizontal size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {items.length === 0 && (
          <EmptyState
            title="No matching tasks"
            description={
              hasFilters
                ? "Try adjusting your search or filters."
                : "Your assigned commitments will appear here."
            }
            action={
              hasFilters ? (
                <button className="button-secondary" onClick={() => onSearch({})}>
                  Clear filters
                </button>
              ) : manager && !mine ? (
                <button className="button-primary" onClick={() => setEditor("new")}>
                  Create task
                </button>
              ) : undefined
            }
          />
        )}
        <div className="table-pagination">
          <span>
            Showing {filtered.length ? (page - 1) * 8 + 1 : 0}–{Math.min(page * 8, filtered.length)}{" "}
            of {filtered.length} tasks
          </span>
          <div>
            <button
              className="icon-button"
              aria-label="Previous page"
              disabled={page === 1}
              onClick={() => update({ page: page - 1 })}
            >
              <ChevronLeft size={17} />
            </button>
            <span>
              Page {page} of {Math.ceil(filtered.length / 8) || 1}
            </span>
            <button
              className="icon-button"
              aria-label="Next page"
              disabled={page * 8 >= filtered.length}
              onClick={() => update({ page: page + 1 })}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>
      <div className="local-info">
        <SlidersHorizontal size={15} />
        <span>Tasks are saved by the backend. Dates and times are in India Standard Time.</span>
      </div>
    </>
  );
}
