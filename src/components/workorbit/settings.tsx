import { useState } from "react";
import {
  UserRound,
  Building2,
  Bell,
  SlidersHorizontal,
  Plug,
  Save,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ShieldCheck,
  Info,
} from "lucide-react";
import { useWorkOrbit } from "../../contexts/workorbit";
import { PageHeading, Avatar } from "./shared";
import { toast } from "sonner";
import { TODAY } from "../../services/live";
export function SettingsWorkspace() {
  const { state, saveSettings } = useWorkOrbit();
  const manager = state.role === "Manager";
  const employee = state.employees.find((e) => e.id === state.employeeId);
  const [form, setForm] = useState(state.settings),
    [connection, setConnection] = useState<"unverified" | "checking" | "connected" | "failed">(
      "unverified",
    ),
    [error, setError] = useState("");
  function save() {
    if (!form.profileName.trim() || !form.workspace.trim()) {
      setError("Profile name and workspace name are required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.profileEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    try {
      const url = new URL(form.apiUrl);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error();
    } catch {
      setError("Enter a complete API URL beginning with http:// or https://.");
      return;
    }
    setError("");
    saveSettings({
      ...form,
      profileName: form.profileName.trim(),
      workspace: form.workspace.trim(),
      apiUrl: form.apiUrl.replace(/\/$/, ""),
    });
  }
  async function testConnection() {
    let url: URL;
    try {
      url = new URL(form.apiUrl);
      if (!["http:", "https:"].includes(url.protocol)) throw new Error();
    } catch {
      setError("Enter a complete API URL before testing the connection.");
      return;
    }
    setConnection("checking");
    setError("");
    try {
      const response = await fetch(`${url.href.replace(/\/$/, "")}/health`, {
        signal: AbortSignal.timeout(8000),
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error();
      const result: unknown = await response.json();
      if (
        typeof result !== "object" ||
        !result ||
        !("status" in result) ||
        !["ok", "healthy"].includes(String(result.status))
      )
        throw new Error();
      setConnection("connected");
      toast.success("The API health endpoint responded successfully. ");
    } catch {
      setConnection("failed");
    }
  }
  return (
    <>
      <PageHeading
        title="Make this workspace yours."
        description="Your profile, preferences, and a clear path to your future backend."
        action={
          <button className="button-primary" onClick={save}>
            <Save size={15} />
            Save changes
          </button>
        }
      />
      {error && (
        <div className="storage-alert" role="alert">
          {error}
        </div>
      )}
      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          {[
            { id: "profile", label: "User profile", icon: UserRound },
            { id: "workspace", label: "Workspace", icon: Building2 },
            { id: "notification-preferences", label: "Notifications", icon: Bell },
            { id: "app-preferences", label: "App preferences", icon: SlidersHorizontal },
            { id: "api-config", label: "API configuration", icon: Plug },
          ].map(({ id, label, icon: Icon }) => (
            <a href={`#${id}`} key={id}>
              <Icon size={16} />
              {label}
            </a>
          ))}
          <div className="settings-demo-note">
            <ShieldCheck size={20} />
            <strong>Demo workspace.</strong>
            <p>Tasks and preferences are saved by your backend.</p>
          </div>
        </nav>
        <div className="settings-panels">
          <section className="panel settings-panel" id="profile">
            <div className="panel-heading">
              <div>
                <h2>
                  <UserRound size={16} />
                  User profile
                </h2>
                <p>Your identity in this demo workspace.</p>
              </div>
            </div>
            <div className="settings-body settings-form">
              <div className="settings-avatar-row">
                <Avatar name={manager ? form.profileName : (employee?.name ?? "Rahul")} />
                <div>
                  <strong>{manager ? form.profileName : employee?.name}</strong>
                  <span>{state.role} demo account</span>
                </div>
                <span className="employee-role">{state.role}</span>
              </div>
              <div className="form-grid">
                <label>
                  Full name
                  <input
                    value={manager ? form.profileName : (employee?.name ?? "")}
                    disabled={!manager}
                    onChange={(e) => setForm({ ...form, profileName: e.target.value })}
                    maxLength={50}
                  />
                </label>
                <label>
                  Email address
                  <input
                    type="email"
                    value={manager ? form.profileEmail : (employee?.email ?? "")}
                    disabled={!manager}
                    onChange={(e) => setForm({ ...form, profileEmail: e.target.value })}
                  />
                </label>
              </div>
              {!manager && (
                <p className="settings-help">
                  Employee profiles are managed by the workspace administrator.
                </p>
              )}
            </div>
          </section>
          <section className="panel settings-panel" id="workspace">
            <div className="panel-heading">
              <div>
                <h2>
                  <Building2 size={16} />
                  Workspace information
                </h2>
                <p>A shared home for your team’s commitments.</p>
              </div>
            </div>
            <div className="settings-body settings-form">
              <label>
                Workspace name
                <input
                  value={form.workspace}
                  maxLength={60}
                  disabled={!manager}
                  onChange={(e) => setForm({ ...form, workspace: e.target.value })}
                />
              </label>
              <div className="workspace-info-grid">
                <div>
                  <span>Workspace mode</span>
                  <strong>Demo roles</strong>
                </div>
                <div>
                  <span>Team members</span>
                  <strong>{state.employees.length} members</strong>
                </div>
                <div>
                  <span>Reference date</span>
                  <strong>{TODAY}</strong>
                </div>
              </div>
            </div>
          </section>
          <section className="panel settings-panel" id="notification-preferences">
            <div className="panel-heading">
              <div>
                <h2>
                  <Bell size={16} />
                  Notification preferences
                </h2>
                <p>Choose the demo task updates you want to see.</p>
              </div>
            </div>
            <div className="settings-body">
              <Preference
                label="Deadline reminders"
                description="Show local deadline reminders in the notifications center."
                checked={form.reminders}
                onChange={(checked) => setForm({ ...form, reminders: checked })}
              />
              <Preference
                label="Task assignments"
                description="Create a demo notification when a task is assigned or updated."
                checked={form.assignments}
                onChange={(checked) => setForm({ ...form, assignments: checked })}
              />
              <Preference
                label="Task completions"
                description="Notify the manager when a commitment is marked complete."
                checked={form.completions}
                onChange={(checked) => setForm({ ...form, completions: checked })}
              />
              <p className="settings-help">
                <Info size={13} />
                No external notification delivery is connected.
              </p>
            </div>
          </section>
          <section className="panel settings-panel" id="app-preferences">
            <div className="panel-heading">
              <div>
                <h2>
                  <SlidersHorizontal size={16} />
                  Application preferences
                </h2>
                <p>A workspace that feels right for you.</p>
              </div>
            </div>
            <div className="settings-body">
              <Preference
                label="Compact task tables"
                description="Use tighter rows to see more tasks at a glance."
                checked={form.compact}
                onChange={(checked) => setForm({ ...form, compact: checked })}
              />
              <div className="theme-display">
                <span>Appearance</span>
                <span className="badge badge-neutral">Professional light</span>
              </div>
            </div>
          </section>
          <section className="panel settings-panel" id="api-config">
            <div className="panel-heading">
              <div>
                <h2>
                  <Plug size={16} />
                  API configuration
                </h2>
                <p>Ready for your independently developed FastAPI backend.</p>
              </div>
              <span
                className={`connection-pill ${connection === "connected" ? "connection-success" : ""}`}
              >
                {connection === "checking" ? (
                  <LoaderCircle size={12} className="spin" />
                ) : connection === "connected" ? (
                  <CheckCircle2 size={12} />
                ) : (
                  <span className="tiny-dot" />
                )}
                {connection === "unverified"
                  ? "Not connected"
                  : connection === "checking"
                    ? "Checking…"
                    : connection === "connected"
                      ? "Health check passed"
                      : "Connection failed"}
              </span>
            </div>
            <div className="settings-body settings-form">
              <label>
                Backend API URL
                <div className="api-url-row">
                  <input
                    type="url"
                    disabled={!manager}
                    value={form.apiUrl}
                    onChange={(e) => {
                      setForm({ ...form, apiUrl: e.target.value });
                      setConnection("unverified");
                    }}
                    placeholder="http://127.0.0.1:8000/api"
                  />
                  {manager && (
                    <button
                      className="button-secondary"
                      disabled={connection === "checking"}
                      onClick={testConnection}
                    >
                      {connection === "checking" ? (
                        <LoaderCircle size={14} className="spin" />
                      ) : (
                        <Plug size={14} />
                      )}
                      Test connection
                    </button>
                  )}
                </div>
              </label>
              {connection === "failed" && (
                <div className="connection-error" role="alert">
                  <AlertCircle size={15} />
                  <p>
                    We couldn’t verify the backend. Check the URL, start your API, and allow
                    requests from this app.
                  </p>
                </div>
              )}
              {connection === "connected" && (
                <p className="settings-help success-text">
                  The backend is healthy. Save changes to use this URL.
                </p>
              )}
            </div>
          </section>
          <div className="settings-save-bottom">
            <span>The API URL and table density apply to this browser only.</span>
            <button className="button-primary" onClick={save}>
              <Save size={15} />
              Save changes
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
function Preference({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="preference-row">
      <div>
        <strong>{label}</strong>
        <p>{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        className={`toggle-switch ${checked ? "switch-on" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}
