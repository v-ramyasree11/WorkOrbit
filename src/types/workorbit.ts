export type Role = "Manager" | "Employee";
export type TaskStatus = "Pending" | "In Progress" | "Completed";
export type Priority = "Low" | "Medium" | "High" | "Urgent";
export interface Employee {
  id: string;
  name: string;
  role: Role;
  email: string;
  title: string;
  initials: string;
}
export interface Task {
  id: string;
  title: string;
  description: string;
  assignee: string;
  createdAt: string;
  deadline: string;
  priority: Priority;
  status: TaskStatus;
  deadlineTime?: string;
  overdue?: boolean;
  completedAt?: string;
}
export type TaskInput = Omit<Task, "id" | "createdAt" | "completedAt">;
export interface Activity {
  id: string;
  description: string;
  actor: string;
  taskId: string;
  timestamp: string;
  type:
    | "created"
    | "assigned"
    | "extracted"
    | "approved"
    | "updated"
    | "completed"
    | "reminder"
    | "escalation"
    | "deleted"
    | "rejected";
}
export interface Notification {
  id: string;
  title: string;
  message: string;
  category: "Reminder" | "Overdue" | "Assignment" | "Escalation" | "Completion";
  timestamp: string;
  read: boolean;
  recipient: string;
  taskId: string;
}
export interface Commitment extends TaskInput {
  id: string;
  missing: string;
  timeDefaulted?: boolean;
  review: "Awaiting review" | "Approved" | "Rejected";
}
export interface Settings {
  profileName: string;
  profileEmail: string;
  workspace: string;
  apiUrl: string;
  reminders: boolean;
  assignments: boolean;
  completions: boolean;
  compact: boolean;
}
export interface DemoState {
  version: 1;
  commitments: Commitment[];
  tasks: Task[];
  employees: Employee[];
  activities: Activity[];
  notifications: Notification[];
  settings: Settings;
  role: Role;
  employeeId: string;
}
