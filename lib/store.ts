"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Item, Order, OrderStatus } from "./types";

const ITEMS_KEY = "bazarshop.items.v3";
const ORDERS_KEY = "bazarshop.orders.v4";

type State = {
  items: Item[];
  orders: Order[];
};

let state: State = { items: [], orders: [] };
const listeners = new Set<() => void>();
let hydrated = false;

function emit() {
  for (const l of listeners) l();
}

function persist() {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ITEMS_KEY, JSON.stringify(state.items));
  window.localStorage.setItem(ORDERS_KEY, JSON.stringify(state.orders));
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  try {
    const rawItems = window.localStorage.getItem(ITEMS_KEY);
    const rawOrders = window.localStorage.getItem(ORDERS_KEY);
    state = {
      items: rawItems ? JSON.parse(rawItems) : [],
      orders: rawOrders ? JSON.parse(rawOrders) : [],
    };
  } catch {
    state = { items: [], orders: [] };
  }
  hydrated = true;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

const SERVER_SNAPSHOT: State = { items: [], orders: [] };

function getServerSnapshot(): State {
  return SERVER_SNAPSHOT;
}

export function useStore<T>(selector: (s: State) => T): T {
  useEffect(() => {
    hydrate();
  }, []);
  return useSyncExternalStore(
    subscribe,
    () => selector(getSnapshot()),
    () => selector(getServerSnapshot())
  );
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export const store = {
  addItem(input: { title: string; description: string; price: number; stock: number }) {
    const item: Item = {
      id: uid(),
      title: input.title.trim(),
      description: input.description.trim(),
      price: Number(input.price) || 0,
      stock: Math.max(0, Math.floor(Number(input.stock) || 0)),
      createdAt: new Date().toISOString(),
    };
    state = { ...state, items: [item, ...state.items] };
    persist();
    emit();
    return item;
  },
  deleteItem(id: string) {
    state = { ...state, items: state.items.filter((i) => i.id !== id) };
    persist();
    emit();
  },
  buy(input: {
    itemId: string;
    buyerName: string;
    contactPhone: string;
    address: string;
  }) {
    const item = state.items.find((i) => i.id === input.itemId);
    if (!item || item.stock <= 0) return null;
    const updatedItems = state.items.map((i) =>
      i.id === item.id ? { ...i, stock: i.stock - 1 } : i
    );
    const order: Order = {
      id: uid(),
      itemId: item.id,
      itemTitle: item.title,
      price: item.price,
      buyerName: input.buyerName.trim(),
      contactPhone: input.contactPhone.trim(),
      address: input.address.trim(),
      status: "purchased",
      createdAt: new Date().toISOString(),
    };
    state = {
      items: updatedItems,
      orders: [order, ...state.orders],
    };
    persist();
    emit();
    return order;
  },
  updateOrder(orderId: string, patch: Partial<Order>) {
    state = {
      ...state,
      orders: state.orders.map((o) =>
        o.id === orderId ? { ...o, ...patch } : o
      ),
    };
    persist();
    emit();
  },
  scheduleOrders(orderIds: string[], routeId: string) {
    const ids = new Set(orderIds);
    state = {
      ...state,
      orders: state.orders.map((o) =>
        ids.has(o.id) ? { ...o, status: "scheduled" as OrderStatus, routeId } : o
      ),
    };
    persist();
    emit();
  },
  syncRoutedOrders(routedShipments: Map<string, string>) {
    let changed = false;
    state = {
      ...state,
      orders: state.orders.map((o) => {
        if (!o.shipmentId || o.routeId) return o;
        const routeId = routedShipments.get(o.shipmentId);
        if (!routeId) return o;
        changed = true;
        return { ...o, routeId, status: "scheduled" as OrderStatus };
      }),
    };
    if (changed) {
      persist();
      emit();
    }
  },
  clearOrders() {
    state = { ...state, orders: [] };
    persist();
    emit();
  },
  resetAll() {
    state = { items: [], orders: [] };
    persist();
    emit();
  },
};
