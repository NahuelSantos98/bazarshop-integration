import { todayIsoDate, todayLocalDayUtcRange } from "./dates";
import { massimpleApi } from "./massimple-api";
import type {
  AssignmentPublic,
  DriverPublic,
  EventListResponse,
  Order,
  PaginatedList,
  PublicListView,
  RoutePublic,
  ShipmentPublic,
  VehiclePublic,
  WebhookPublic,
  WebhookWithSecret,
} from "./types";

const LIST_PAGE_SIZE = 20;

export { todayIsoDate };

export async function fetchPaginatedList<T>(
  fetcher: (query: Record<string, string>) => Promise<{ data: unknown }>,
  page: number,
  extraQuery: Record<string, string> = {}
): Promise<PaginatedList<T>> {
  const { data } = await fetcher({
    page: String(page),
    limit: String(LIST_PAGE_SIZE),
    ...extraQuery,
  });
  return data as PaginatedList<T>;
}

export async function fetchDriversList(page: number) {
  return fetchPaginatedList<DriverPublic>(
    (query) => massimpleApi.listDrivers(query),
    page
  );
}

export async function fetchVehiclesList(page: number) {
  return fetchPaginatedList<VehiclePublic>(
    (query) => massimpleApi.listVehicles(query),
    page
  );
}

export async function fetchAssignmentsList(page: number) {
  return fetchPaginatedList<AssignmentPublic>(
    (query) => massimpleApi.listAssignments(query),
    page
  );
}

export async function fetchAvailableDrivers() {
  const { data } = await massimpleApi.listDrivers({
    page: "1",
    limit: "100",
    available_only: "true",
  });
  return (data as PaginatedList<DriverPublic>).data;
}

export async function fetchAvailableVehicles() {
  const { data } = await massimpleApi.listVehicles({
    page: "1",
    limit: "100",
    available_only: "true",
  });
  return (data as PaginatedList<VehiclePublic>).data;
}

export async function fetchAssignableRoutes() {
  const { data } = await massimpleApi.listRoutes({
    page: "1",
    limit: "100",
    has_assignment: "false",
  });
  return (data as PaginatedList<RoutePublic>).data;
}

export async function fetchAssignmentsWithoutRoute() {
  const { data } = await massimpleApi.listAssignments({
    page: "1",
    limit: "100",
    status: "active",
  });
  return (data as PaginatedList<AssignmentPublic>).data.filter(
    (assignment) => !assignment.route_id
  );
}

export async function assignRouteToAssignment(
  assignmentId: string,
  routeId: string
) {
  const { data } = await massimpleApi.updateAssignment(assignmentId, {
    route_id: routeId,
  });
  return data as AssignmentPublic;
}

export async function deleteDriver(id: string) {
  await massimpleApi.deleteDriver(id);
}

export async function deleteVehicle(id: string) {
  await massimpleApi.deleteVehicle(id);
}

export async function deleteShipment(id: string) {
  await massimpleApi.deleteShipment(id);
}

export async function unassignAssignment(
  id: string,
  idempotencyKey: string,
  reason?: string
) {
  const { data } = await massimpleApi.unassignAssignment(
    id,
    idempotencyKey,
    reason ? { reason } : {}
  );
  return data as AssignmentPublic;
}

export async function deleteAssignment(id: string) {
  await massimpleApi.deleteAssignment(id);
}

export async function deleteRoute(id: string) {
  await massimpleApi.deleteRoute(id);
}

export async function unassignRoute(
  routeId: string,
  idempotencyKey: string,
  reason?: string
) {
  const { data } = await massimpleApi.unassignRoute(
    routeId,
    idempotencyKey,
    reason ? { reason } : {}
  );
  return data as RoutePublic;
}

export async function fetchShipmentsList(
  view: PublicListView,
  page: number
): Promise<PaginatedList<ShipmentPublic>> {
  const query: Record<string, string> = {
    page: String(page),
    limit: String(LIST_PAGE_SIZE),
  };

  if (view === "today") {
    query.date = todayIsoDate();
  }

  const { data } = await massimpleApi.listShipments(query);
  return data as PaginatedList<ShipmentPublic>;
}

export async function fetchRoutedShipments(): Promise<Map<string, string>> {
  const routed = new Map<string, string>();
  let page = 1;

  for (;;) {
    const batch = await fetchShipmentsList("all", page);
    for (const shipment of batch.data) {
      if (shipment.assigned_route_id) {
        routed.set(shipment.id, shipment.assigned_route_id);
      }
    }
    if (!batch.has_more) break;
    page += 1;
  }

  return routed;
}

/** Envíos pending sin ruta (GET /shipments/available). Sin filtro de fecha por defecto. */
export async function fetchAvailableShipments(options?: {
  date?: string;
  maxPages?: number;
}) {
  const maxPages = options?.maxPages ?? 5;
  const all: ShipmentPublic[] = [];
  let page = 1;

  for (let i = 0; i < maxPages; i++) {
    const query: Record<string, string> = {
      page: String(page),
      limit: "50",
    };
    if (options?.date) query.date = options.date;

    const { data } = await massimpleApi.listAvailableShipments(query);
    const batch = data as PaginatedList<ShipmentPublic>;
    all.push(...batch.data);
    if (!batch.has_more) break;
    page += 1;
  }

  return all;
}

export function bazarOrderIdFromShipmentExternalId(
  externalId: string | null | undefined
): string | null {
  if (!externalId?.startsWith("bazar-")) return null;
  return externalId.slice("bazar-".length) || null;
}

export async function fetchRoutesList(
  view: PublicListView,
  page: number
): Promise<PaginatedList<RoutePublic>> {
  const query: Record<string, string> = {
    page: String(page),
    limit: String(LIST_PAGE_SIZE),
  };

  if (view === "today") {
    const range = todayLocalDayUtcRange();
    query.date_from = range.date_from;
    query.date_to = range.date_to;
  }

  const { data } = await massimpleApi.listRoutes(query);
  return data as PaginatedList<RoutePublic>;
}

function formatAddress(address: string) {
  const trimmed = address.trim();
  if (/argentina/i.test(trimmed)) return trimmed;
  return `${trimmed}, Buenos Aires, Argentina`;
}

export async function createShipmentForOrder(
  order: Pick<
    Order,
    "id" | "buyerName" | "contactPhone" | "address" | "itemTitle" | "price"
  >
) {
  const body = {
    external_id: `bazar-${order.id}`,
    destination: {
      name: order.buyerName,
      address: formatAddress(order.address),
      contact_name: order.buyerName,
      contact_phone: order.contactPhone,
    },
    content: order.itemTitle,
    amount_to_collect: order.price,
    scheduled_date: todayIsoDate(),
  };

  const { data } = await massimpleApi.createShipment(
    body,
    `shipment-bazar-${order.id}`
  );

  return data as ShipmentPublic;
}

function newRouteAttemptId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export async function createRouteForShipments(
  shipments: Pick<ShipmentPublic, "id" | "external_id">[]
) {
  if (shipments.length === 0) {
    throw new Error("No hay shipments para armar la ruta");
  }

  const shipmentExternalIds = shipments
    .map((s) => s.external_id)
    .filter((id): id is string => Boolean(id));

  // Idempotency-Key must match the same body for 24h. A key derived only from shipment ids
  // conflicts when external_id uses Date.now() (e.g. recreating a route after DELETE).
  const routeExternalId = `bazar-route-${newRouteAttemptId()}`;

  const body: Record<string, unknown> = {
    external_id: routeExternalId,
    name: `Despacho bazar ${new Date().toLocaleDateString("es-AR")}`,
    optimize: true,
  };

  if (shipmentExternalIds.length === shipments.length) {
    body.shipment_external_ids = shipmentExternalIds;
  } else if (shipmentExternalIds.length > 0) {
    body.shipment_external_ids = shipmentExternalIds;
    body.shipment_ids = shipments
      .filter((s) => !s.external_id)
      .map((s) => s.id);
  } else {
    body.shipment_ids = shipments.map((s) => s.id);
  }

  const { data } = await massimpleApi.createRoute(
    body,
    routeExternalId
  );

  return data as RoutePublic;
}

export async function createRouteForOrders(
  orders: Pick<Order, "id" | "shipmentId">[]
) {
  if (orders.length === 0) {
    throw new Error("No hay órdenes para armar la ruta");
  }

  const shipments = orders.map((o) => ({
    id: o.shipmentId || `bazar-${o.id}`,
    external_id: `bazar-${o.id}` as string,
  }));

  return createRouteForShipments(shipments);
}

export async function updateDriver(id: string, body: Record<string, unknown>) {
  const { data } = await massimpleApi.updateDriver(id, body);
  return data as DriverPublic;
}

export async function changeDriverPassword(id: string, password: string) {
  const { data } = await massimpleApi.changeDriverPassword(id, { password });
  const response = data as { data: DriverPublic };
  return response.data;
}

export async function updateVehicle(id: string, body: Record<string, unknown>) {
  const { data } = await massimpleApi.updateVehicle(id, body);
  return data as VehiclePublic;
}

export async function updateShipment(id: string, body: Record<string, unknown>) {
  const { data } = await massimpleApi.updateShipment(id, body);
  return data as ShipmentPublic;
}

export async function updateRoute(id: string, body: Record<string, unknown>) {
  const { data } = await massimpleApi.updateRoute(id, body);
  return data as RoutePublic;
}

export async function fetchWebhooksList() {
  const { data } = await massimpleApi.listWebhooks();
  const response = data as { webhooks?: WebhookPublic[] };
  return response.webhooks ?? [];
}

export async function fetchWebhook(id: string) {
  const { data } = await massimpleApi.getWebhook(id);
  return data as WebhookPublic;
}

export async function createWebhook(body: Record<string, unknown>) {
  const { data, status } = await massimpleApi.createWebhook(body);
  return { webhook: data as WebhookWithSecret, status };
}

export async function fetchEvents(query: {
  after?: string;
  types?: string;
  limit?: string;
}) {
  const { data } = await massimpleApi.listEvents({
    after: query.after,
    types: query.types,
    limit: query.limit,
  });
  return data as EventListResponse;
}
