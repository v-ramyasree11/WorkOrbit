import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Plus,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Sparkles,
  CheckCircle2,
  Clock3,
  TriangleAlert,
  ChevronRight,
  MoreHorizontal,
} from "lucide-react";
import { useWorkOrbit } from "../../contexts/workorbit";
import { Avatar, Badge, PageHeading, SummaryCards, EmptyState, dateLabel } from "./shared";
import { taskStats, isOverdue } from "../../services/demo-engine";
import { TODAY, daysBefore } from "../../services/live";
import { AutomationPanel } from "./automation-panel";
const chartColors = ["var(--primary)", "var(--chart-progress)", "var(--chart-pending)"];
export function Dashboard() {
  const { state, setEditor } = useWorkOrbit();
  const [period, setPeriod] = useState("7");
  const manager = state.role === "Manager";
  const tasks = state.tasks.filter((t) => manager || t.assignee === state.employeeId);
  const stats = taskStats(tasks);
  const upcoming = tasks
    .filter((t) => t.status !== "Completed" && t.deadline >= TODAY)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .slice(0, 4);
  const overdue = tasks.filter(isOverdue);
  const trend = Array.from({ length: Number(period) }, (_, i) => {
    const date = daysBefore(Number(period) - 1 - i);
    return {
      day: dateLabel(date),
      completed: tasks.filter(
        (t) => t.status === "Completed" && (t.completedAt?.slice(0, 10) ?? t.deadline) <= date,
      ).length,
    };
  });
  const distribution = [
    { name: "Completed", value: stats.completed },
    { name: "In progress", value: stats.inProgress },
    { name: "Pending", value: stats.pending },
  ];
  const people = state.employees.filter(
    (e) => e.role === "Employee" && (manager || e.id === state.employeeId),
  );
  return (
    <>
      <PageHeading
        title={manager ? "Your team, at a glance." : "Your work, at a glance."}
        description={`Welcome back, ${manager ? state.settings.profileName : (people[0]?.name ?? "Rahul")}. Here’s what’s happening in your workspace.`}
        action={
          <div className="heading-actions">
            <span className="date-pill">
              <CalendarDays size={15} />
              {dateLabel(TODAY)}
            </span>
            {manager && (
              <button className="button-primary" onClick={() => setEditor("new")}>
                <Plus size={16} />
                Create task
              </button>
            )}
          </div>
        }
      />
      <div className="demo-banner">
        <span className="demo-banner-icon">
          <Sparkles size={17} />
        </span>
        <p>
          <strong>You’re exploring WorkOrbit.</strong> Demo accounts, with data saved by the
          WorkOrbit backend.
        </p>
        <span className="demo-label">DEMO WORKSPACE</span>
      </div>
      <SummaryCards tasks={tasks} />
      {manager && <AutomationPanel />}
      <div className="dashboard-charts">
        <section className="panel trend-panel">
          <div className="panel-heading">
            <div>
              <h2>Task completion trend</h2>
              <p>A little progress, every day.</p>
            </div>
            <select
              className="subtle-select"
              aria-label="Trend period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option value="7">Last 7 days</option>
              <option value="12">Last 12 days</option>
            </select>
          </div>
          <div className="chart-summary">
            <strong>{stats.completed}</strong>
            <span>tasks completed</span>
            <span className="trend-indicator">
              <ArrowUpRight size={14} />
              {stats.rate}% of all tasks
            </span>
          </div>
          <div className="trend-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 15, right: 12, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="completion-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.16} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                  tickMargin={13}
                  minTickGap={20}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid var(--border)",
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="var(--primary)"
                  strokeWidth={2.7}
                  fill="url(#completion-fill)"
                  dot={false}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-footer">
            <span className="legend-dot primary-dot" />
            Completed tasks
            <span className="chart-footnote">Every completed commitment counts.</span>
          </div>
        </section>
        <section className="panel status-panel">
          <div className="panel-heading">
            <div>
              <h2>Task status</h2>
              <p>Where your work stands.</p>
            </div>
            <ListStatusIcon />
          </div>
          <div className="donut-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distribution}
                  dataKey="value"
                  innerRadius={66}
                  outerRadius={86}
                  paddingAngle={stats.total ? 4 : 0}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                  isAnimationActive={false}
                >
                  {distribution.map((d, i) => (
                    <Cell key={d.name} fill={chartColors[i]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid var(--border)",
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-label">
              <strong>{stats.total}</strong>
              <span>Total tasks</span>
            </div>
          </div>
          <div className="distribution-legend">
            {distribution.map((d, i) => (
              <div key={d.name}>
                <span className={`legend-dot distribution-${i}`} />
                <span>{d.name}</span>
                <strong>{d.value}</strong>
                <small>{stats.total ? Math.round((d.value / stats.total) * 100) : 0}%</small>
              </div>
            ))}
          </div>
        </section>
      </div>
      <div className="dashboard-middle">
        <section className="panel deadlines-panel">
          <div className="panel-heading">
            <div>
              <h2>
                Upcoming deadlines<span className="heading-count">{upcoming.length}</span>
              </h2>
              <p>Keep your next commitments in sight.</p>
            </div>
            <Link to={manager ? "/tasks" : "/my-tasks"} className="text-link">
              View all
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="deadline-list">
            {upcoming.length ? (
              upcoming.map((t) => (
                <button key={t.id} className="deadline-row" onClick={() => setEditor(t)}>
                  <span className="task-check">
                    <CheckCircle2 size={17} />
                  </span>
                  <div className="deadline-main">
                    <strong>{t.title}</strong>
                    <span>
                      {t.id}
                      <span className="separator-dot">·</span>
                      {state.employees.find((e) => e.id === t.assignee)?.name}
                    </span>
                  </div>
                  <Badge value={t.priority} />
                  <span className={`deadline-date ${t.deadline === TODAY ? "due-today" : ""}`}>
                    <CalendarDays size={13} />
                    {t.deadline === TODAY ? "Today" : dateLabel(t.deadline)}
                  </span>
                  <ChevronRight size={15} />
                </button>
              ))
            ) : (
              <EmptyState title="All caught up" description="There are no upcoming deadlines." />
            )}
          </div>
          {overdue.length > 0 && (
            <Link
              to={manager ? "/tasks" : "/my-tasks"}
              search={{ deadline: "overdue" }}
              className="overdue-callout"
            >
              <TriangleAlert size={15} />
              <span>
                <strong>{overdue.length} overdue tasks</strong> need a little attention.
              </span>
              <ArrowRight size={15} />
            </Link>
          )}
        </section>
        <section className="panel activity-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent activity</h2>
              <p>Your workspace in motion.</p>
            </div>
            <Link to="/activity" className="text-link">
              View all
              <ArrowRight size={14} />
            </Link>
          </div>
          <div className="recent-timeline">
            {state.activities
              .filter((a) => manager || tasks.some((t) => t.id === a.taskId))
              .slice(0, 4)
              .map((a) => (
                <div key={a.id} className="recent-event">
                  <span
                    className={`event-icon ${a.type === "completed" ? "event-success" : a.type === "reminder" ? "event-warning" : "event-primary"}`}
                  >
                    {a.type === "completed" ? (
                      <CheckCircle2 size={14} />
                    ) : a.type === "reminder" ? (
                      <Clock3 size={14} />
                    ) : (
                      <Plus size={14} />
                    )}
                  </span>
                  <div>
                    <p>
                      <strong>{a.actor}</strong> {a.description}
                    </p>
                    <span>
                      {new Date(a.timestamp).toLocaleTimeString("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                      })}{" "}
                      · {dateLabel(a.timestamp)}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </section>
      </div>
      <section className="panel team-performance">
        <div className="panel-heading">
          <div>
            <h2>Team performance</h2>
            <p>Shared goals. Individual progress.</p>
          </div>
          {manager && (
            <Link to="/team" className="text-link">
              View team
              <ArrowRight size={14} />
            </Link>
          )}
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>TEAM MEMBER</th>
                <th>ASSIGNED</th>
                <th>COMPLETED</th>
                <th>PENDING</th>
                <th>COMPLETION RATE</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {people.map((e) => {
                const s = taskStats(tasks.filter((t) => t.assignee === e.id));
                return (
                  <tr key={e.id}>
                    <td>
                      <div className="person-cell">
                        <Avatar name={e.name} />
                        <div>
                          <strong>{e.name}</strong>
                          <small>{e.title}</small>
                        </div>
                      </div>
                    </td>
                    <td>{s.total} tasks</td>
                    <td>
                      <span className="completed-number">{s.completed}</span>
                    </td>
                    <td>{s.pending + s.inProgress}</td>
                    <td>
                      <div className="progress-cell">
                        <div className="progress-track">
                          <span style={{ width: `${s.rate}%` }} />
                        </div>
                        <strong>{s.rate}%</strong>
                      </div>
                    </td>
                    <td>
                      <Link
                        to={manager ? "/tasks" : "/my-tasks"}
                        search={{ employee: e.id }}
                        aria-label={`View ${e.name}'s tasks`}
                        className="icon-button"
                      >
                        <ArrowUpRight size={17} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      {manager && (
        <div className="assistant-promo">
          <div className="promo-icon">
            <Sparkles size={22} />
          </div>
          <div>
            <h3>Great work starts with a clear commitment.</h3>
            <p>Turn meeting notes into actionable tasks with the AI Assistant.</p>
          </div>
          <Link to="/assistant" className="button-secondary">
            Try the AI Assistant
            <ArrowRight size={15} />
          </Link>
        </div>
      )}
    </>
  );
}
function ListStatusIcon() {
  return <MoreHorizontal size={19} className="muted-icon" />;
}
