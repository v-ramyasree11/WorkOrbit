import { apiRequest } from "./api";
import type { Employee } from "../types/workorbit";
export const employeesService = {
  list: (url: string) => apiRequest<Employee[]>(url, "/employees"),
  get: (url: string, id: string) =>
    apiRequest<Employee>(url, `/employees/${encodeURIComponent(id)}`),
};
