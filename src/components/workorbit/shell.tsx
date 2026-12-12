import { useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Sparkles,
  ListTodo,
  CheckSquare,
  Bell,
  Users,
  History,
  Settings,
  Search,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Menu,
  X,
  Orbit,
  ArrowUpRight,
  ShieldCheck,
  Command,
  Plus,
} from "lucide-react";
import { useWorkOrbit } from "../../contexts/workorbit";
import { Avatar } from "./shared";
import { TaskDialog } from "./task-dialog";
const nav = [
  { to: "/" as const, label: "Dashboard", icon: LayoutDashboard },
  { to: "/assistant" as const, label: "AI Assistant", icon: Sparkles },
  { to: "/tasks" as const, label: "All Tasks", icon: ListTodo },
  { to: "/my-tasks" as const, label: "My Tasks", icon: CheckSquare },
  { to: "/notifications" as const, label: "Notifications", icon: Bell },
  { to: "/team" as const, label: "Team Management", icon: Users },
  { to: "/activity" as const, label: "Activity History", icon: History },
  { to: "/settings" as const, label: "Settings", icon: Settings },
];
export function AppShell({ children }: { children: ReactNode }) {
  const { state, ready, storageError, setRole, setEditor } = useWorkOrbit();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState(false),
    [mobile, setMobile] = useState(false),
    [search, setSearch] = useState(""),
    [searchOpen, setSearchOpen] = useState(false);
  const current = nav.find((n) => n.to === path)?.label ?? "Workspace";
  const manager = state.role === "Manager";
  const person = manager
    ? state.settings.profileName
    : (state.employees.find((e) => e.id === state.employeeId)?.name ?? "Rahul");
  const notifications = state.notifications.filter(
      (n) => manager || n.recipient === state.employeeId,
    ),
    unread = notifications.filter((n) => !n.read).length;
  const results = search.trim()
    ? state.tasks
        .filter(
          (t) =>
            (manager || t.assignee === state.employeeId) &&
            t.title.toLowerCase().includes(search.toLowerCase()),
        )
        .slice(0, 5)
    : [];
  useEffect(() => {
    setMobile(false);
    setSearchOpen(false);
  }, [path]);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        document.getElementById("global-search")?.focus();
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
        setMobile(false);
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <div
      className={`app-shell ${collapsed ? "sidebar-collapsed" : ""} ${state.settings.compact ? "density-compact" : ""}`}
    >
      {mobile && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        />
      )}
      <aside className={`sidebar ${mobile ? "mobile-open" : ""}`}>
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Orbit size={25} strokeWidth={2} />
          </span>
          <span className="brand-name">
            WorkOrbit<span className="brand-dot">.</span>
          </span>
        </Link>
        <button
          className="mobile-close icon-button"
          aria-label="Close navigation"
          onClick={() => setMobile(false)}
        >
          <X size={20} />
        </button>
        <div className="workspace-switch">
          <span className="workspace-icon">W</span>
          <div>
            <strong>{state.settings.workspace}</strong>
            <span>Team workspace</span>
          </div>
          <ChevronDown size={14} />
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {nav.map(({ to, label, icon: Icon }, i) => {
            if (!manager && (to === "/assistant" || to === "/team")) return null;
            return (
              <Link
                key={to}
                to={to}
                className={`nav-item ${path === to ? "active" : ""} ${i === 5 ? "nav-separated" : ""}`}
                title={collapsed ? label : undefined}
              >
                <Icon size={19} />
                <span>{label}</span>
                {to === "/assistant" && <span className="new-pill">NEW</span>}
                {to === "/notifications" && unread > 0 && (
                  <span className="nav-count">{unread}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-sidebar-card">
            <span className="demo-icon">
              <ShieldCheck size={18} />
            </span>
            <strong>A space to explore</strong>
            <p>
              Try every workflow with
              <br />
              your demo workspace.
            </p>
            <Link to="/settings">
              Demo workspace
              <ArrowUpRight size={14} />
            </Link>
          </div>
          <button
            className="collapse-control"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronsRight size={17} />
            ) : (
              <>
                <ChevronsLeft size={17} />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
          <Link to="/settings" className="sidebar-profile">
            <Avatar name={person} />
            <div>
              <strong>{person}</strong>
              <span>{state.role} account</span>
            </div>
            <Settings size={17} />
          </Link>
        </div>
      </aside>
      <div className="main-wrap">
        <header className="topbar">
          <div className="topbar-title">
            <button
              className="mobile-menu icon-button"
              aria-label="Open navigation"
              onClick={() => setMobile(true)}
            >
              <Menu size={20} />
            </button>
            <span className="breadcrumb-workspace">
              Workspace<span>/</span>
            </span>
            <strong>{current}</strong>
          </div>
          <div className="topbar-actions">
            <div className="global-search">
              <Search size={16} />
              <input
                id="global-search"
                aria-label="Search workspace"
                placeholder="Search anything..."
                value={search}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSearchOpen(true);
                }}
              />
              <span className="keyboard-shortcut">
                <Command size={10} />K
              </span>
              {searchOpen && search.trim() && (
                <div className="search-results">
                  <div className="search-results-label">TASKS</div>
                  {results.length ? (
                    results.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setEditor(t);
                          setSearchOpen(false);
                          setSearch("");
                        }}
                      >
                        <CheckSquare size={16} />
                        <span>
                          {t.title}
                          <small>{t.id}</small>
                        </span>
                      </button>
                    ))
                  ) : (
                    <p>No tasks match “{search}”.</p>
                  )}
                </div>
              )}
            </div>
            <div className="role-control">
              <span className="role-indicator" />
              <select
                aria-label="Demo role"
                value={state.role}
                onChange={(e) => setRole(e.target.value as "Manager" | "Employee")}
              >
                <option value="Manager">Manager demo</option>
                <option value="Employee">Employee demo</option>
              </select>
            </div>
            <Link
              to="/notifications"
              className="notification-bell"
              aria-label={`Notifications, ${unread} unread`}
            >
              <Bell size={19} />
              {unread > 0 && <span />}
            </Link>
            <Link to="/settings" className="topbar-avatar" aria-label="Your profile">
              <Avatar name={person} small />
            </Link>
          </div>
        </header>
        <main className="main-content">
          {storageError && (
            <div role="alert" className="storage-alert">
              {storageError}
            </div>
          )}
          {!ready ? (
            <div className="workspace-loading" role="status">
              Loading your demo workspace…
            </div>
          ) : (
            <div data-testid="workspace-ready">{children}</div>
          )}
          <footer className="workspace-footer">
            <span>
              <span className="tiny-dot tone-primary" />
              Demo workspace
            </span>
            <span>WorkOrbit · Clarity. Accountability. Progress.</span>
            <span>Demo roles are not real sign-in</span>
          </footer>
        </main>
      </div>
      <TaskDialog />
      {searchOpen && (
        <button
          className="search-dismiss"
          tabIndex={-1}
          aria-label="Close search"
          onClick={() => setSearchOpen(false)}
        />
      )}
    </div>
  );
}
