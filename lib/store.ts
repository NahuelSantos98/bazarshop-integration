"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Item, Order, OrderStatus } from "./types";

const ITEMS_KEY = "bazarshop.items";
const ORDERS_KEY = "bazarshop.orders";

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

function getServerSnapshot(): State {
  return { items: [], orders: [] };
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
  buy(input: { itemId: string; buyerName: string; address: string }) {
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
  setOrderStatus(orderId: string, status: OrderStatus, shipmentId?: string) {
    state = {
      ...state,
      orders: state.orders.map((o) =>
        o.id === orderId ? { ...o, status, shipmentId: shipmentId ?? o.shipmentId } : o
      ),
    };
    persist();
    emit();
  },
  resetAll() {
    state = { items: [], orders: [] };
    persist();
    emit();
  },
};
