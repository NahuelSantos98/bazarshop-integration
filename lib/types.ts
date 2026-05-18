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
  address: string;
  status: OrderStatus;
  createdAt: string;
  shipmentId?: string;
};
