import { describe, it, expect } from "vitest";
import { initialState, sampleCommitments } from "../data/demo";
import {
  demoReducer,
  isOverdue,
  taskStats,
  validateTask,
  syncTaskAlerts,
} from "../services/demo-engine";
import type { TaskInput } from "../types/workorbit";
const input: TaskInput = {
  title: "Review release",
  description: "Review the launch checklist",
  assignee: "rahul",
  deadline: "2026-12-16",
  priority: "High",
  status: "Pending",
};
const meta = { uid: "test-action", timestamp: "2026-12-12T12:00:00Z" };
describe("WorkOrbit task rules", () => {
  it("creates a task, activity and assignment notification from shared state", () => {
    const state = initialState();
    const next = demoReducer(state, { type: "save", input, ...meta });
    expect(next.tasks).toHaveLength(state.tasks.length + 1);
    expect(taskStats(next.tasks).total).toBe(state.tasks.length + 1);
    expect(next.activities[0]?.type).toBe("created");
    expect(next.notifications[0]?.category).toBe("Assignment");
  });
  it("requires a title, owner and deadline", () => {
    expect(validateTask({ ...input, title: " " })).toContain("title");
    expect(validateTask({ ...input, assignee: "" })).toContain("employee");
    expect(validateTask({ ...input, deadline: "" })).toContain("deadline");
  });
  it("counts only unfinished tasks with past deadlines as overdue", () => {
    const task = initialState().tasks[0]!;
    expect(isOverdue({ ...task, status: "Pending", deadline: "2026-12-11" })).toBe(true);
    expect(isOverdue({ ...task, status: "Completed", deadline: "2026-12-11" })).toBe(false);
    expect(isOverdue({ ...task, status: "Pending", deadline: "2026-12-12" })).toBe(false);
  });
  it("approving explicitly creates a task and approval activity", () => {
    const state = initialState();
    const next = demoReducer(state, { type: "save", input, approved: true, ...meta });
    expect(next.tasks.length).toBe(state.tasks.length + 1);
    expect(next.activities[0]?.type).toBe("approved");
  });
  it("extracting and rejecting commitments never silently create tasks", () => {
    const state = initialState();
    const extracted = demoReducer(state, { type: "commitments", commitments: sampleCommitments() });
    const rejected = demoReducer(extracted, {
      type: "event",
      description: "rejected a commitment",
      eventType: "rejected",
      ...meta,
    });
    expect(rejected.tasks).toEqual(state.tasks);
    expect(rejected.activities[0]?.type).toBe("rejected");
  });
  it("employee can change their own status but not assignee or priority", () => {
    const state = { ...initialState(), role: "Employee" as const, employeeId: "rahul" };
    const task = state.tasks.find((t) => t.assignee === "rahul")!;
    const next = demoReducer(state, {
      type: "save",
      id: task.id,
      input: { ...task, assignee: "priya", priority: "Urgent", status: "In Progress" },
      ...meta,
    });
    const updated = next.tasks.find((t) => t.id === task.id);
    expect(updated?.status).toBe("In Progress");
    expect(updated?.assignee).toBe("rahul");
    expect(updated?.priority).toBe(task.priority);
  });
  it("employee cannot create, delete, approve, or update another employee task", () => {
    const state = { ...initialState(), role: "Employee" as const, employeeId: "rahul" };
    const other = state.tasks.find((t) => t.assignee === "priya")!;
    expect(demoReducer(state, { type: "save", input, ...meta })).toBe(state);
    expect(demoReducer(state, { type: "delete", id: other.id, ...meta })).toBe(state);
    expect(demoReducer(state, { type: "commitments", commitments: sampleCommitments() })).toBe(
      state,
    );
    expect(
      demoReducer(state, {
        type: "save",
        id: other.id,
        input: { ...other, status: "Completed" },
        ...meta,
      }),
    ).toBe(state);
  });
  it("status changes and deletion recalculate counts from the same tasks", () => {
    const state = initialState();
    const task = state.tasks.find((t) => t.status === "Pending")!;
    const next = demoReducer(state, {
      type: "save",
      id: task.id,
      input: { ...task, status: "Completed" },
      ...meta,
    });
    expect(taskStats(next.tasks).completed).toBe(taskStats(state.tasks).completed + 1);
    expect(taskStats(next.tasks).pending).toBe(taskStats(state.tasks).pending - 1);
    expect(next.activities[0]?.type).toBe("completed");
    const deleted = demoReducer(next, { type: "delete", id: task.id, ...meta });
    expect(deleted.tasks).toHaveLength(state.tasks.length - 1);
  });
  it("marks only the employee’s own notifications read", () => {
    const state = { ...initialState(), role: "Employee" as const, employeeId: "rahul" };
    const next = demoReducer(state, { type: "read" });
    expect(next.notifications.filter((n) => n.recipient === "rahul").every((n) => n.read)).toBe(
      true,
    );
    expect(next.notifications.find((n) => n.id === "n2")?.read).toBe(false);
  });
  it("respects assignment and completion notification preferences", () => {
    const state = initialState();
    state.settings.assignments = false;
    state.settings.completions = false;
    expect(demoReducer(state, { type: "save", input, ...meta }).notifications).toEqual(
      state.notifications,
    );
  });
});

describe("Local deadline alerts", () => {
  it("creates reminders and overdue escalations only once per task deadline", () => {
    const state = initialState();
    const next = syncTaskAlerts(state, meta.timestamp);
    expect(
      next.notifications.some((n) => n.category === "Escalation" && n.taskId === "WO-1013"),
    ).toBe(true);
    expect(next.activities.some((a) => a.id === "overdue-WO-1013-2026-12-10")).toBe(true);
    expect(syncTaskAlerts(next, meta.timestamp)).toBe(next);
  });
  it("does not generate upcoming reminders when disabled", () => {
    const state = initialState();
    state.settings.reminders = false;
    const next = syncTaskAlerts(state, meta.timestamp);
    expect(next.notifications.filter((n) => n.id.startsWith("n-reminder-"))).toHaveLength(0);
  });
  it("keeps workspace administration manager-only", () => {
    const state = { ...initialState(), role: "Employee" as const };
    const next = demoReducer(state, {
      type: "settings",
      settings: {
        ...state.settings,
        workspace: "Other workspace",
        apiUrl: "https://other.example",
        compact: true,
      },
    });
    expect(next.settings.workspace).toBe(state.settings.workspace);
    expect(next.settings.apiUrl).toBe(state.settings.apiUrl);
    expect(next.settings.compact).toBe(true);
  });
});

describe("Task lifecycle edge cases", () => {
  it("never reuses an identifier after deleting the newest task", () => {
    const created = demoReducer(initialState(), { type: "save", input, ...meta });
    const id = created.tasks[0]!.id;
    const deleted = demoReducer(created, { type: "delete", id, ...meta, uid: "delete-action" });
    const next = demoReducer(deleted, { type: "save", input, ...meta, uid: "next-action" });
    expect(next.tasks[0]!.id).not.toBe(id);
  });
  it("clears the completion date when an employee reopens a task", () => {
    const state = { ...initialState(), role: "Employee" as const, employeeId: "rahul" };
    const task = state.tasks.find((t) => t.assignee === "rahul" && t.status === "Completed")!;
    const next = demoReducer(state, {
      type: "save",
      id: task.id,
      input: { ...task, status: "In Progress" },
      ...meta,
    });
    expect(next.tasks.find((t) => t.id === task.id)?.completedAt).toBeUndefined();
  });
});

describe("Notification read state", () => {
  it("lets an employee mark only their own notification unread again", () => {
    const base = { ...initialState(), role: "Employee" as const, employeeId: "rahul" };
    const read = demoReducer(base, { type: "read" });
    const own = read.notifications.find((n) => n.recipient === "rahul");
    const other = read.notifications.find((n) => n.recipient !== "rahul");
    if (own) {
      const next = demoReducer(read, { type: "unread", id: own.id });
      expect(next.notifications.find((n) => n.id === own.id)?.read).toBe(false);
    }
    if (other) {
      const next = demoReducer(read, { type: "unread", id: other.id });
      expect(next.notifications.find((n) => n.id === other.id)?.read).toBe(other.read);
    }
  });
});
