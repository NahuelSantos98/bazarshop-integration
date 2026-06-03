import { apiLog } from "./api-log";

type RequestOptions = {
  body?: unknown;
  idempotencyKey?: string;
  query?: Record<string, string | undefined>;
};

function buildPath(path: string, query?: Record<string, string | undefined>) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (!query) return normalized;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, value);
  }

  const qs = params.toString();
  return qs ? `${normalized}?${qs}` : normalized;
}

export async function massimpleRequest<T = unknown>(
  method: string,
  path: string,
  options: RequestOptions = {}
): Promise<{ data: T; status: number }> {
  const start = performance.now();
  const fullPath = buildPath(path, options.query);
  const url = `/api/massimple${fullPath}`;

  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.idempotencyKey) {
    headers["Idempotency-Key"] = options.idempotencyKey;
  }

  try {
    const res = await fetch(url, {
      method,
      headers,
      body:
        options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

    const text = await res.text();
    let data: T;
    try {
      data = (text ? JSON.parse(text) : {}) as T;
    } catch {
      data = text as T;
    }
    const durationMs = Math.round(performance.now() - start);

    apiLog.add({
      method: method.toUpperCase(),
      path: fullPath,
      requestBody: options.body,
      status: res.status,
      responseBody: data,
      durationMs,
      error: res.ok ? undefined : `HTTP ${res.status}`,
    });

    if (!res.ok) {
      const apiMessage =
        typeof data === "object" &&
        data !== null &&
        "error" in data &&
        typeof (data as { error?: { message?: unknown } }).error?.message ===
          "string"
          ? String((data as { error: { message: string } }).error.message)
          : typeof data === "object" &&
              data !== null &&
              "message" in data
            ? String((data as { message: unknown }).message)
            : `HTTP ${res.status}`;
      throw new Error(apiMessage);
    }

    return { data, status: res.status };
  } catch (err) {
    const durationMs = Math.round(performance.now() - start);
    const message = err instanceof Error ? err.message : String(err);

    apiLog.add({
      method: method.toUpperCase(),
      path: fullPath,
      requestBody: options.body,
      durationMs,
      error: message,
    });

    throw err;
  }
}

export const massimpleApi = {
  whoami: () => massimpleRequest("GET", "/whoami"),
  listShipments: (query: Record<string, string | undefined>) =>
    massimpleRequest("GET", "/shipments", { query }),
  listAvailableShipments: (query: Record<string, string | undefined>) =>
    massimpleRequest("GET", "/shipments/available", { query }),
  listRoutes: (query: Record<string, string | undefined>) =>
    massimpleRequest("GET", "/routes", { query }),
  getShipment: (id: string) =>
    massimpleRequest("GET", `/shipments/${encodeURIComponent(id)}`),
  getRoute: (id: string) =>
    massimpleRequest("GET", `/routes/${encodeURIComponent(id)}`),
  getRouteStops: (routeId: string) =>
    massimpleRequest("GET", `/routes/${encodeURIComponent(routeId)}/stops`),
  listDrivers: (query: Record<string, string | undefined>) =>
    massimpleRequest("GET", "/drivers", { query }),
  getDriver: (id: string) =>
    massimpleRequest("GET", `/drivers/${encodeURIComponent(id)}`),
  createDriver: (body: unknown, idempotencyKey: string) =>
    massimpleRequest("POST", "/drivers", { body, idempotencyKey }),
  updateDriver: (id: string, body: unknown) =>
    massimpleRequest("PATCH", `/drivers/${encodeURIComponent(id)}`, { body }),
  changeDriverPassword: (id: string, body: { password: string }) =>
    massimpleRequest(
      "POST",
      `/drivers/${encodeURIComponent(id)}/change-password`,
      { body }
    ),
  updateVehicle: (id: string, body: unknown) =>
    massimpleRequest("PATCH", `/vehicles/${encodeURIComponent(id)}`, { body }),
  updateShipment: (id: string, body: unknown) =>
    massimpleRequest("PATCH", `/shipments/${encodeURIComponent(id)}`, { body }),
  updateRoute: (id: string, body: unknown) =>
    massimpleRequest("PATCH", `/routes/${encodeURIComponent(id)}`, { body }),
  deleteDriver: (id: string) =>
    massimpleRequest("DELETE", `/drivers/${encodeURIComponent(id)}`),
  deleteVehicle: (id: string) =>
    massimpleRequest("DELETE", `/vehicles/${encodeURIComponent(id)}`),
  deleteShipment: (id: string) =>
    massimpleRequest("DELETE", `/shipments/${encodeURIComponent(id)}`),
  listVehicles: (query: Record<string, string | undefined>) =>
    massimpleRequest("GET", "/vehicles", { query }),
  getVehicle: (id: string) =>
    massimpleRequest("GET", `/vehicles/${encodeURIComponent(id)}`),
  createVehicle: (body: unknown, idempotencyKey: string) =>
    massimpleRequest("POST", "/vehicles", { body, idempotencyKey }),
  listAssignments: (query: Record<string, string | undefined>) =>
    massimpleRequest("GET", "/assignments", { query }),
  getAssignment: (id: string) =>
    massimpleRequest("GET", `/assignments/${encodeURIComponent(id)}`),
  createAssignment: (body: unknown, idempotencyKey: string) =>
    massimpleRequest("POST", "/assignments", { body, idempotencyKey }),
  updateAssignment: (id: string, body: unknown) =>
    massimpleRequest("PATCH", `/assignments/${encodeURIComponent(id)}`, { body }),
  deleteAssignment: (id: string) =>
    massimpleRequest("DELETE", `/assignments/${encodeURIComponent(id)}`),
  unassignAssignment: (id: string, idempotencyKey: string, body: unknown = {}) =>
    massimpleRequest("POST", `/assignments/${encodeURIComponent(id)}/unassign`, {
      body,
      idempotencyKey,
    }),
  unassignRoute: (routeId: string, idempotencyKey: string, body: unknown = {}) =>
    massimpleRequest("POST", `/routes/${encodeURIComponent(routeId)}/unassign`, {
      body,
      idempotencyKey,
    }),
  deleteRoute: (id: string) =>
    massimpleRequest("DELETE", `/routes/${encodeURIComponent(id)}`),
  createShipment: (body: unknown, idempotencyKey: string) =>
    massimpleRequest("POST", "/shipments", { body, idempotencyKey }),
  createRoute: (body: unknown, idempotencyKey: string) =>
    massimpleRequest("POST", "/routes", {
      body,
      idempotencyKey,
    }),
  optimizeRoute: (routeId: string, idempotencyKey: string) =>
    massimpleRequest("POST", `/routes/${routeId}/optimize`, {
      idempotencyKey,
    }),
  assignVehicle: (
    routeId: string,
    body: unknown,
    idempotencyKey: string
  ) =>
    massimpleRequest("POST", `/routes/${routeId}/assign-vehicle`, {
      body,
      idempotencyKey,
    }),
  listWebhooks: () => massimpleRequest("GET", "/webhooks"),
  getWebhook: (id: string) =>
    massimpleRequest("GET", `/webhooks/${encodeURIComponent(id)}`),
  createWebhook: (body: unknown) =>
    massimpleRequest("POST", "/webhooks", { body }),
  listEvents: (query: Record<string, string | undefined>) =>
    massimpleRequest("GET", "/events", { query }),
};
