export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
export const defaultApiUrl = import.meta.env["VITE_API_BASE_URL"] || "http://127.0.0.1:8000/api";
export async function apiRequest<T>(
  baseUrl: string,
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
    signal: options.signal ?? AbortSignal.timeout(10000),
  });
  if (!response.ok)
    throw new ApiError(`The API request failed (${response.status}).`, response.status);
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
