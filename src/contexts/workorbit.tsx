import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { validateTask, type DemoAction } from "../services/demo-engine";
import { defaultApiUrl } from "../services/api";
import { request } from "../services/live";
import type { Commitment, DemoState, Role, Settings, Task, TaskInput } from "../types/workorbit";

const STORAGE_KEY = "workorbit-live-v1"; // only UI preferences live in the browser now
export interface Extraction {
  source: "llm" | "demo_fallback";
  warnings: string[];
  commitments: Commitment[];
}
export interface AutomationResult {
  reminders_sent: number;
  overdue_notifications: number;
  escalations_sent: number;
  errors: string[];
}
interface Store {
  state: DemoState;
  ready: boolean;
  storageError: string;
  dispatch: (action: DemoAction) => void;
  saveTask: (input: TaskInput, id?: string, draftId?: string) => Promise<boolean>;
  deleteTask: (id: string) => void;
  extractNotes: (notes: string) => Promise<Extraction | null>;
  updateCommitment: (c: Commitment, reject?: boolean) => Promise<boolean>;
  runAutomation: () => Promise<AutomationResult | null>;
  getBriefing: () => Promise<{ source: string; briefing: string } | null>;
  editor: Task | "new" | null;
  setEditor: React.Dispatch<React.SetStateAction<Task | "new" | null>>;
  setRole: (role: Role) => void;
  saveSettings: (settings: Settings) => void;
}

const emptyState: DemoState = {
  version: 1,
  commitments: [],
  tasks: [],
  employees: [],
  activities: [],
  notifications: [],
  role: "Manager",
  employeeId: "rahul",
  settings: {
    profileName: "Manager",
    profileEmail: "manager@workorbit.demo",
    workspace: "WorkOrbit Workspace",
    apiUrl: defaultApiUrl,
    reminders: true,
    assignments: true,
    completions: true,
    compact: false,
  },
};

const Context = createContext<Store | null>(null);
export function WorkOrbitProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(emptyState);
  const [loaded, setLoaded] = useState(false),
    [ready, setReady] = useState(false),
    [storageError, setError] = useState(""),
    [editor, setEditor] = useState<Task | "new" | null>(null);
  const url = state.settings.apiUrl;
  const user = state.role === "Manager" ? "manager" : state.employeeId;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
      setState((s) => ({
        ...s,
        role: saved.role === "Employee" ? "Employee" : "Manager",
        employeeId: saved.employeeId || s.employeeId,
        settings: {
          ...s.settings,
          apiUrl: saved.apiUrl || s.settings.apiUrl,
          compact: !!saved.compact,
        },
      }));
    } catch {
      /* storage unavailable: keep defaults */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const { role, employeeId, settings } = state;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ role, employeeId, apiUrl: settings.apiUrl, compact: settings.compact }),
      );
    } catch {
      /* ignore */
    }
  }, [loaded, state]);

  const refresh = useCallback(async () => {
    const get = <T,>(path: string) => request<T>(url, user, path);
    try {
      const [employees, tasks, notifications, activities, shared, commitments] = await Promise.all([
        get<DemoState["employees"]>("/employees"),
        get<Task[]>("/tasks"),
        get<DemoState["notifications"]>("/notifications"),
        get<DemoState["activities"]>("/activity"),
        get<Omit<Settings, "apiUrl" | "compact">>("/settings"),
        user === "manager" ? get<Commitment[]>("/commitments") : Promise.resolve([]),
      ]);
      setState((s) => ({
        ...s,
        employees,
        tasks,
        notifications,
        activities,
        commitments,
        settings: {
          ...s.settings,
          ...shared,
          apiUrl: s.settings.apiUrl,
          compact: s.settings.compact,
        },
      }));
      setError("");
    } catch {
      setError(`Cannot reach the backend at ${url}. Start it with: uvicorn main:app --reload`);
    }
    setReady(true);
  }, [url, user]);

  useEffect(() => {
    if (!loaded) return;
    void refresh();
    const timer = setInterval(() => void refresh(), 20000);
    return () => clearInterval(timer);
  }, [loaded, refresh]);

  /** Run a write, reload from the database, and report failures honestly. */
  async function send<T>(path: string, method: string, body?: unknown): Promise<T | null> {
    try {
      const result = await request<T>(url, user, path, method, body);
      await refresh();
      return (result ?? true) as T;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The request failed.");
      return null;
    }
  }

  function dispatch(action: DemoAction) {
    if (action.type === "read")
      void send(`/notifications/${action.id ? `${action.id}/read` : "read-all"}`, "PATCH");
    else if (action.type === "unread") void send(`/notifications/${action.id}/unread`, "PATCH");
    else if (action.type === "employee") setState((s) => ({ ...s, employeeId: action.id }));
  }

  async function saveTask(input: TaskInput, id?: string, draftId?: string) {
    const invalid = validateTask(input);
    if (invalid) {
      toast.error(invalid);
      return false;
    }
    const result =
      id && state.role === "Employee"
        ? await send(`/tasks/${id}/status`, "PATCH", { status: input.status })
        : id
          ? await send(`/tasks/${id}`, "PATCH", input)
          : await send("/tasks", "POST", { ...input, ...(draftId ? { draftId } : {}) });
    if (result === null) return false;
    toast.success(
      draftId ? "Commitment approved. Task created." : id ? "Task updated" : "Task created",
    );
    return true;
  }

  return (
    <Context.Provider
      value={{
        state,
        ready,
        storageError,
        dispatch,
        saveTask,
        deleteTask: async (id) => {
          if ((await send(`/tasks/${id}`, "DELETE")) !== null) toast.success("Task deleted");
        },
        extractNotes: (notes) => send<Extraction>("/ai/extract", "POST", { notes }),
        updateCommitment: async (c, reject) =>
          (await send(
            `/commitments/${c.id}`,
            "PATCH",
            reject
              ? { review: "Rejected" }
              : {
                  title: c.title,
                  description: c.description,
                  assignee: c.assignee,
                  deadline: c.deadline,
                  deadlineTime: c.deadlineTime,
                  priority: c.priority,
                },
          )) !== null,
        runAutomation: () => send<AutomationResult>("/automation/run", "POST"),
        getBriefing: () => send<{ source: string; briefing: string }>("/ai/briefing", "POST"),
        editor,
        setEditor,
        setRole: (role) => {
          setEditor(null);
          setState((s) => ({ ...s, role }));
        },
        saveSettings: async (settings) => {
          setState((s) => ({
            ...s,
            settings: { ...s.settings, apiUrl: settings.apiUrl, compact: settings.compact },
          }));
          if (state.role === "Manager") {
            const { apiUrl, compact: _compact, ...shared } = settings;
            try {
              await request(apiUrl, user, "/settings", "PUT", { ...shared, compact: false });
            } catch {
              toast.error("Settings could not be saved to the backend.");
              return;
            }
          }
          toast.success("Settings saved");
        },
      }}
    >
      {children}
    </Context.Provider>
  );
}
export function useWorkOrbit() {
  const value = useContext(Context);
  if (!value) throw new Error("WorkOrbit provider is missing");
  return value;
}
