import type { DemoState, Task, TaskInput, Role, Settings, Commitment } from "../types/workorbit";
import { DEMO_TODAY } from "../data/demo";
export const isOverdue = (task: Task) =>
  task.overdue ?? (task.status !== "Completed" && task.deadline < DEMO_TODAY);
export function taskStats(tasks: Task[]) {
  const completed = tasks.filter((t) => t.status === "Completed").length;
  return {
    total: tasks.length,
    completed,
    pending: tasks.filter((t) => t.status === "Pending").length,
    inProgress: tasks.filter((t) => t.status === "In Progress").length,
    overdue: tasks.filter(isOverdue).length,
    rate: tasks.length ? Math.round((completed / tasks.length) * 100) : 0,
  };
}
export function validateTask(input: TaskInput): string {
  if (!input.title.trim()) return "Please enter a task title.";
  if (input.title.trim().length > 160) return "Task titles must be 160 characters or fewer.";
  if (!input.assignee) return "Please select an employee.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.deadline) || Number.isNaN(Date.parse(input.deadline)))
    return "Please choose a valid deadline.";
  return "";
}
export type DemoAction =
  | { type: "sync"; timestamp: string }
  | { type: "commitments"; commitments: Commitment[] }
  | {
      type: "save";
      input: TaskInput;
      id?: string;
      approved?: boolean;
      uid: string;
      timestamp: string;
    }
  | { type: "delete"; id: string; uid: string; timestamp: string }
  | { type: "read"; id?: string }
  | { type: "unread"; id: string }
  | { type: "role"; role: Role }
  | { type: "employee"; id: string }
  | { type: "settings"; settings: Settings }
  | {
      type: "event";
      description: string;
      eventType: "extracted" | "rejected";
      uid: string;
      timestamp: string;
    };
export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  const actor =
    state.role === "Manager"
      ? state.settings.profileName
      : (state.employees.find((e) => e.id === state.employeeId)?.name ?? "Employee");
  if (action.type === "commitments")
    return state.role === "Manager" ? { ...state, commitments: action.commitments } : state;
  if (action.type === "role") return { ...state, role: action.role };
  if (action.type === "employee") return { ...state, employeeId: action.id };
  if (action.type === "settings")
    return {
      ...state,
      settings:
        state.role === "Manager"
          ? action.settings
          : {
              ...action.settings,
              profileName: state.settings.profileName,
              profileEmail: state.settings.profileEmail,
              workspace: state.settings.workspace,
              apiUrl: state.settings.apiUrl,
            },
    };
  if (action.type === "sync") return syncTaskAlerts(state, action.timestamp);
  if (action.type === "unread")
    return {
      ...state,
      notifications: state.notifications.map((n) =>
        n.id === action.id && (state.role === "Manager" || n.recipient === state.employeeId)
          ? { ...n, read: false }
          : n,
      ),
    };
  if (action.type === "read")
    return {
      ...state,
      notifications: state.notifications.map((n) =>
        (!action.id || n.id === action.id) &&
        (state.role === "Manager" || n.recipient === state.employeeId)
          ? { ...n, read: true }
          : n,
      ),
    };
  if (action.type === "event") {
    if (state.role !== "Manager") return state;
    return {
      ...state,
      activities: [
        {
          id: action.uid,
          description: action.description,
          actor,
          taskId: "",
          timestamp: action.timestamp,
          type: action.eventType,
        },
        ...state.activities,
      ],
    };
  }
  if (action.type === "delete") {
    if (state.role !== "Manager") return state;
    const task = state.tasks.find((t) => t.id === action.id);
    if (!task) return state;
    return {
      ...state,
      tasks: state.tasks.filter((t) => t.id !== action.id),
      activities: [
        {
          id: action.uid,
          description: `deleted “${task.title}”`,
          actor,
          taskId: task.id,
          timestamp: action.timestamp,
          type: "deleted",
        },
        ...state.activities,
      ],
    };
  }
  if (validateTask(action.input)) return state;
  const previous = state.tasks.find((t) => t.id === action.id);
  if (state.role === "Employee" && (!previous || previous.assignee !== state.employeeId))
    return state;
  const input =
    state.role === "Employee" && previous
      ? { ...previous, status: action.input.status }
      : action.input;
  const id =
    previous?.id ??
    `WO-${Math.max(1000, ...[...state.tasks.map((t) => t.id), ...state.activities.map((a) => a.taskId)].map((id) => Number(id.replace("WO-", "")) || 1000)) + 1}`;
  const task: Task = {
    title: input.title.trim(),
    description: input.description,
    assignee: input.assignee,
    deadline: input.deadline,
    priority: input.priority,
    status: input.status,
    id,
    createdAt: previous?.createdAt ?? action.timestamp.slice(0, 10),
    ...(input.status === "Completed"
      ? { completedAt: previous?.completedAt ?? action.timestamp }
      : {}),
  };
  const type = action.approved
    ? "approved"
    : !previous
      ? "created"
      : task.status === "Completed" && previous.status !== "Completed"
        ? "completed"
        : "updated";
  const verb =
    type === "approved"
      ? "approved a commitment and created"
      : type === "created"
        ? "created"
        : type === "completed"
          ? "completed"
          : "updated";
  const category = type === "completed" ? "Completion" : "Assignment";
  const notify =
    category === "Completion" ? state.settings.completions : state.settings.assignments;
  return {
    ...state,
    tasks: previous ? state.tasks.map((t) => (t.id === id ? task : t)) : [task, ...state.tasks],
    activities: [
      {
        id: action.uid,
        description: `${verb} “${task.title}”`,
        actor,
        taskId: id,
        timestamp: action.timestamp,
        type,
      },
      ...state.activities,
    ],
    notifications: notify
      ? [
          {
            id: `n-${action.uid}`,
            title:
              category === "Completion"
                ? "Task completed"
                : previous
                  ? "Task updated"
                  : "New task assigned",
            message: `${task.title} · ${state.employees.find((e) => e.id === task.assignee)?.name ?? "Employee"}`,
            category,
            timestamp: action.timestamp,
            read: false,
            recipient: category === "Completion" ? "manager" : task.assignee,
            taskId: id,
          },
          ...state.notifications,
        ]
      : state.notifications,
  };
}

export function syncTaskAlerts(state: DemoState, timestamp: string): DemoState {
  let notifications = state.notifications,
    activities = state.activities;
  for (const task of state.tasks) {
    if (task.status === "Completed") continue;
    const overdue = isOverdue(task);
    const days = (Date.parse(task.deadline) - Date.parse(DEMO_TODAY)) / 86400000;
    if (!overdue && (!state.settings.reminders || days < 0 || days > 2)) continue;
    const key = `${overdue ? "overdue" : "reminder"}-${task.id}-${task.deadline}`;
    if (activities.some((a) => a.id === key)) continue;
    const employee = state.employees.find((e) => e.id === task.assignee)?.name ?? "Employee";
    notifications = [
      {
        id: `n-${key}`,
        title: overdue ? "A task is overdue" : "A deadline is approaching",
        message: `${task.title} · ${employee} · Due ${task.deadline}`,
        category: overdue ? "Overdue" : "Reminder",
        timestamp,
        read: false,
        recipient: task.assignee,
        taskId: task.id,
      },
      ...notifications,
    ];
    activities = [
      {
        id: key,
        description: overdue
          ? `marked “${task.title}” overdue`
          : `generated a deadline reminder for “${task.title}”`,
        actor: "WorkOrbit demo",
        taskId: task.id,
        timestamp,
        type: "reminder",
      },
      ...activities,
    ];
    if (overdue) {
      notifications = [
        {
          id: `n-escalation-${key}`,
          title: "Manager attention needed",
          message: `Follow up with ${employee} on ${task.title}.`,
          category: "Escalation",
          timestamp,
          read: false,
          recipient: "manager",
          taskId: task.id,
        },
        ...notifications,
      ];
      activities = [
        {
          id: `escalation-${key}`,
          description: `recorded a manager escalation for “${task.title}”`,
          actor: "WorkOrbit demo",
          taskId: task.id,
          timestamp,
          type: "escalation",
        },
        ...activities,
      ];
    }
  }
  return activities === state.activities ? state : { ...state, activities, notifications };
}
