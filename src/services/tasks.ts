import { apiRequest } from "./api";
import type { Task, TaskInput } from "../types/workorbit";
export const tasksService = {
  list: (url: string) => apiRequest<Task[]>(url, "/tasks"),
  create: (url: string, input: TaskInput) =>
    apiRequest<Task>(url, "/tasks", { method: "POST", body: JSON.stringify(input) }),
  update: (url: string, id: string, input: Partial<TaskInput>) =>
    apiRequest<Task>(url, `/tasks/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
  remove: (url: string, id: string) =>
    apiRequest<void>(url, `/tasks/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
