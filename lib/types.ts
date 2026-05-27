export type Item = {
  id: string;
  title: string;
  description: string;
  price: number;
  stock: number;
  createdAt: string;
};

export type OrderStatus =
  | "purchased"
  | "scheduled"
  | "in_transit"
  | "delivered"
  | "cancelled";

export type Order = {
  id: string;
  itemId: string;
  itemTitle: string;
  price: number;
  buyerName: string;
  contactPhone: string;
  address: string;
  status: OrderStatus;
  createdAt: string;
  shipmentId?: string;
  routeId?: string;
  apiError?: string;
};

export type ShipmentPublic = {
  id: string;
  external_id: string | null;
  tracking_number: string | null;
  status: string;
  content?: string;
  amount_to_collect?: number;
  destination?: {
    name?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    address?: string | null;
    contact_name?: string | null;
    contact_phone?: string | null;
  };
  scheduled_date?: string | null;
  assigned_route_id?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type RoutePublic = {
  id: string;
  external_id: string | null;
  name: string | null;
  status: string;
  planned_departure_at?: string | null;
  stops_count?: number;
  assigned?: boolean;
  assignment_id?: string | null;
  driver_id?: string | null;
  vehicle_id?: string | null;
  progress?: number;
  created_at?: string;
  updated_at?: string;
};

export type RouteStopPublic = {
  id: string;
  route_id: string;
  shipment_id: string;
  sequence: number;
  stop_type?: string;
  lat?: number;
  lng?: number;
  status?: string;
};

export type RouteStopsList = {
  object: "list";
  data: RouteStopPublic[];
  total: number;
};

export type PaginatedList<T> = {
  object: "list";
  data: T[];
  total: number;
  page: number;
  limit: number;
  has_more: boolean;
};

export type WhoamiResponse = {
  application: {
    id: string;
    name: string;
    env: string;
    scopes: string[];
  };
  company_id: string;
};

export type PublicListView = "today" | "all";

export type DriverPublic = {
  id: string;
  external_id: string | null;
  name: string;
  document: string;
  phone: string;
  license_number?: string;
  license_type?: string;
  preferred_areas?: string[];
  experience?: number;
  status: string;
  distribution_center_id?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type DriverCreateResponse = {
  data: DriverPublic;
  temporary_password?: string;
};

export type VehiclePublic = {
  id: string;
  external_id: string | null;
  plate: string;
  license_plate?: string;
  type: string;
  brand?: string | null;
  model?: string | null;
  year?: number | null;
  mileage?: number;
  status: string;
  distribution_center_id?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type AssignmentPublic = {
  id: string;
  external_id: string | null;
  driver_id: string;
  vehicle_id: string;
  route_id?: string | null;
  distribution_center_id?: string | null;
  status: string;
  start_date?: string | null;
  end_date?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type WebhookPublic = {
  id: string;
  url: string;
  description?: string | null;
  events: string[];
  secret_prefix?: string;
  status: "active" | "paused" | string;
  created_at?: string;
  last_delivery_at?: string | null;
  last_delivery_status?: number | null;
};

export type WebhookWithSecret = WebhookPublic & {
  secret: string;
};

export type WebhookListResponse = {
  webhooks: WebhookPublic[];
};

/** CloudEvents 1.0 envelope from GET /v1/events */
export type EventPublic = {
  id: string;
  type: string;
  source: string;
  specversion: string;
  time: string;
  data: Record<string, unknown>;
};

export type EventListResponse = {
  events: EventPublic[];
  next_cursor: string | null;
};
