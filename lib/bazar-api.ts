import { todayIsoDate, todayLocalDayUtcRange } from "./dates";
import { massimpleApi } from "./massimple-api";
import type {
  AssignmentPublic,
  DriverPublic,
  Order,
  PaginatedList,
  PublicListView,
  RoutePublic,
  ShipmentPublic,
  VehiclePublic,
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

export async function createRouteForOrders(
  orders: Pick<Order, "id" | "shipmentId">[]
) {
  const shipmentIds = orders
    .map((o) => o.shipmentId)
    .filter((id): id is string => Boolean(id));

  if (shipmentIds.length === 0) {
    throw new Error("No hay shipments para armar la ruta");
  }

  const body = {
    external_id: `bazar-route-${Date.now()}`,
    name: `Despacho bazar ${new Date().toLocaleDateString("es-AR")}`,
    shipment_ids: shipmentIds,
    optimize: true,
  };

  const idempotencyKey = `route-${[...shipmentIds].sort().join("-")}`;
  const { data } = await massimpleApi.createRouteFromShipments(
    body,
    idempotencyKey
  );

  return data as RoutePublic;
}
