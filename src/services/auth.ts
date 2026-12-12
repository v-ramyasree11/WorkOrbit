import { apiRequest } from "./api";
import type { Employee } from "../types/workorbit";
export interface AuthSession {
  accessToken: string;
  user: Employee;
}
export const authService = {
  login: (url: string, email: string, password: string) =>
    apiRequest<AuthSession>(url, "/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: (url: string, token: string) =>
    apiRequest<Employee>(url, "/auth/me", { headers: { Authorization: `Bearer ${token}` } }),
};
