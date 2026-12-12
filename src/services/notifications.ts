import { apiRequest } from "./api";
import type { Notification } from "../types/workorbit";
export const notificationsService = {
  list: (url: string) => apiRequest<Notification[]>(url, "/notifications"),
  markRead: (url: string, id: string) =>
    apiRequest<void>(url, `/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" }),
};
