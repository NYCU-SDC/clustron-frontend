import { getAccessToken } from "@/lib/token";
import { ApiError } from "@/types/generic";

// In container environments, backend URL is handled by Nginx. So keep VITE_BACKEND_BASE_URL empty in the app.
// In local development, you still need to set VITE_BACKEND_BASE_URL to point to your backend.

const BASE_URL = import.meta.env.VITE_BACKEND_BASE_URL || "";

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getAccessToken();

  // A FormData body must not get an explicit Content-Type: the browser sets
  // "multipart/form-data; boundary=..." itself, and overriding it drops the boundary.
  const isFormData = options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errorStatus = res.status;
    let errorMessage = `API Error (${res.status})`;
    let errorData: unknown = null;

    try {
      const error = await res.json();
      errorData = error;
      errorStatus = error.status || errorStatus;
      errorMessage = error.detail || error.message || errorMessage;
    } catch {
      // ignore
    }
    console.error("❌ [api] Error:", errorMessage);
    const err = new Error(errorMessage) as ApiError;
    err.name = errorStatus.toString();
    err.data = errorData;
    throw err;
  }

  // 204 (No Content) and 202 (Accepted) carry no body, so res.json() would throw.
  if (res.status === 204 || res.status === 202) {
    return { message: "success" } as T;
  }

  return res.json();
}
