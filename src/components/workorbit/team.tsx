import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Users,
  ArrowRight,
  Mail,
  ShieldCheck,
  CheckCircle2,
  Clock3,
  TriangleAlert,
} from "lucide-react";
import { useWorkOrbit } from "../../contexts/workorbit";
import { taskStats } from "../../services/demo-engine";
import { PageHeading, Avatar, Badge, EmptyState } from "./shared";
import { ManagerOnly } from "./assistant";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../ui/dialog";
import type { Employee } from "../../types/workorbit";
export function TeamWorkspace() {
  const { state, setEditor } = useWorkOrbit();
  const [profile, setProfile] = useState<Employee | null>(null);
  if (state.role !== "Manager") return <ManagerOnly title="Team management is manager-only" />;
  const stats = taskStats(state.tasks);
  return (
    <>
      <PageHeading
        title="Good work is a team effort."
        description="See who owns what, celebrate progress, and keep your team moving together."
        action={
          <span className="date-pill">
            <Users size={15} />
            {state.employees.length} team members
          </span>
        }
      />
      <div className="team-overview">
        <div>
          <span className="tone-primary stat-icon">
            <Users size={19} />
          </span>
          <div>
            <strong>{state.employees.length}</strong>
            <span>Team members</span>
          </div>
        </div>
        <div>
          <span className="tone-success stat-icon">
            <CheckCircle2 size={19} />
          </span>
          <div>
            <strong>{stats.rate}%</strong>
            <span>Team completion rate</span>
          </div>
        </div>
        <div>
          <span className="tone-warning stat-icon">
            <Clock3 size={19} />
          </span>
          <div>
            <strong>{stats.inProgress}</strong>
            <span>Tasks in progress</span>
          </div>
        </div>
      </div>
      <div className="team-grid">
        {state.employees.map((e) => {
          const tasks = state.tasks.filter((t) => t.assignee === e.id),
            s = taskStats(tasks);
          return (
            <article className="panel employee-card" key={e.id}>
              <div className="employee-top">
                <Avatar name={e.name} />
                <span className={`employee-role ${e.role === "Manager" ? "manager-role" : ""}`}>
                  {e.role === "Manager" && <ShieldCheck size={11} />} {e.role}
                </span>
              </div>
              <h2>{e.name}</h2>
              <p>{e.title}</p>
              <span className="employee-email">
                <Mail size={13} />
                {e.email}
              </span>
              <div className="employee-stats">
                <div>
                  <strong>{s.total}</strong>
                  <span>Assigned</span>
                </div>
                <div>
                  <strong className="success-text">{s.completed}</strong>
                  <span>Completed</span>
                </div>
                <div>
                  <strong>{s.pending + s.inProgress}</strong>
                  <span>Open</span>
                </div>
              </div>
              <div className="employee-progress">
                <div>
                  <span>Completion rate</span>
                  <strong>{s.rate}%</strong>
                </div>
                <div className="progress-track">
                  <span style={{ width: `${s.rate}%` }} />
                </div>
              </div>
              <div className="employee-bottom">
                <span>
                  {s.overdue > 0 ? (
                    <>
                      <TriangleAlert size={12} />
                      {s.overdue} overdue
                    </>
                  ) : e.role === "Manager" ? (
                    "Workspace administrator"
                  ) : (
                    "No overdue tasks"
                  )}
                </span>
                <button className="text-link" onClick={() => setProfile(e)}>
                  View profile
                  <ArrowRight size={13} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <section className="panel team-workload">
        <div className="panel-heading">
          <div>
            <h2>Team workload</h2>
            <p>A balanced team makes steady progress.</p>
          </div>
          <Link to="/tasks" className="text-link">
            Manage tasks
            <ArrowRight size={14} />
          </Link>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>ASSIGNED</th>
                <th>COMPLETED</th>
                <th>PENDING</th>
                <th>IN PROGRESS</th>
                <th>OVERDUE</th>
                <th>COMPLETION</th>
              </tr>
            </thead>
            <tbody>
              {state.employees
                .filter((e) => e.role === "Employee")
                .map((e) => {
                  const s = taskStats(state.tasks.filter((t) => t.assignee === e.id));
                  return (
                    <tr key={e.id}>
                      <td>
                        <div className="person-cell">
                          <Avatar name={e.name} small />
                          {e.name}
                        </div>
                      </td>
                      <td>{s.total}</td>
                      <td className="success-text">{s.completed}</td>
                      <td>{s.pending}</td>
                      <td>{s.inProgress}</td>
                      <td className={s.overdue ? "danger-text" : ""}>{s.overdue}</td>
                      <td>{s.rate}%</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>
      <Dialog open={profile !== null} onOpenChange={(open) => !open && setProfile(null)}>
        {profile && (
          <DialogContent className="task-modal">
            <div className="profile-dialog-title">
              <Avatar name={profile.name} />
              <div>
                <DialogTitle>{profile.name}</DialogTitle>
                <DialogDescription>
                  {profile.title} · {profile.role}
                </DialogDescription>
              </div>
            </div>
            <p className="employee-email">
              <Mail size={14} />
              {profile.email}
            </p>
            <h3 className="profile-tasks-label">Assigned tasks</h3>
            <div className="profile-task-list">
              {state.tasks
                .filter((t) => t.assignee === profile.id)
                .map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setProfile(null);
                      setEditor(t);
                    }}
                  >
                    <div>
                      <strong>{t.title}</strong>
                      <span>{t.id}</span>
                    </div>
                    <Badge value={t.status} />
                  </button>
                ))}
              {!state.tasks.some((t) => t.assignee === profile.id) && (
                <EmptyState
                  title="No assigned tasks"
                  description="This member oversees the workspace rather than owning employee tasks."
                />
              )}
            </div>
            <Link
              to="/tasks"
              search={{ employee: profile.id }}
              className="button-secondary"
              onClick={() => setProfile(null)}
            >
              View task summary
              <ArrowRight size={14} />
            </Link>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
