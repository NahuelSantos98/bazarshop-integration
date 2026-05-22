import { apiLog } from "./api-log";
import { store } from "./store";

const LEGACY_STORAGE_KEYS = [
  "bazarshop.items",
  "bazarshop.items.v2",
  "bazarshop.orders",
  "bazarshop.orders.v2",
  "bazarshop.orders.v3",
];

export function resetBazar() {
  store.resetAll();
  apiLog.clear();

  if (typeof window === "undefined") return;

  for (const key of LEGACY_STORAGE_KEYS) {
    window.localStorage.removeItem(key);
  }
  window.localStorage.removeItem("bazarshop.items.v3");
  window.localStorage.removeItem("bazarshop.orders.v4");
}
