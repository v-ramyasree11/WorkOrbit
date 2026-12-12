import { apiRequest } from "./api";

/** Today's date in India, as YYYY-MM-DD. */
export const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
  new Date(),
);
export const daysBefore = (count: number) =>
  new Date(Date.parse(`${TODAY}T00:00:00Z`) - count * 86400000).toISOString().slice(0, 10);
export const request = <T>(
  url: string,
  user: string,
  path: string,
  method = "GET",
  body?: unknown,
) =>
  apiRequest<T>(url, path, {
    method,
    headers: { "X-User-Id": user },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(45000),
  });
