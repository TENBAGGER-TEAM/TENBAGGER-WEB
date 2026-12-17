export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  if (init.method && !["GET", "HEAD"].includes(init.method.toUpperCase())) {
    const csrf = await fetch("/api/v1/auth/csrf", { cache: "no-store" });
    if (csrf.ok) {
      const payload = await csrf.json() as { token?: string };
      if (payload.token) headers.set("X-XSRF-TOKEN", payload.token);
    }
  }
  return fetch(`/api/v1/${path.replace(/^\//, "")}`, { ...init, headers, cache: "no-store", credentials: "same-origin" });
}

export function errorMessage(value: unknown, fallback: string) {
  return value instanceof Error ? value.message : fallback;
}
