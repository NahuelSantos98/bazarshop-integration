"use client";

import { useSyncExternalStore } from "react";

export type ApiLogEntry = {
  id: string;
  timestamp: string;
  method: string;
  path: string;
  requestBody?: unknown;
  status?: number;
  responseBody?: unknown;
  error?: string;
  durationMs: number;
};

type State = {
  entries: ApiLogEntry[];
};

let state: State = { entries: [] };
const listeners = new Set<() => void>();

const SERVER_SNAPSHOT: State = { entries: [] };

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

function getServerSnapshot(): State {
  return SERVER_SNAPSHOT;
}

export function useApiLogs(): ApiLogEntry[] {
  return useSyncExternalStore(
    subscribe,
    () => getSnapshot().entries,
    () => getServerSnapshot().entries
  );
}

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export const apiLog = {
  add(entry: Omit<ApiLogEntry, "id" | "timestamp">) {
    const full: ApiLogEntry = {
      id: uid(),
      timestamp: new Date().toISOString(),
      ...entry,
    };

    state = { entries: [full, ...state.entries].slice(0, 100) };
    emit();

    const statusLabel = full.error
      ? `ERROR: ${full.error}`
      : `${full.status ?? "?"}`;

    console.log(
      `[+simple API] ${full.method} ${full.path} → ${statusLabel} (${full.durationMs}ms)`,
      {
        request: full.requestBody,
        response: full.responseBody,
      }
    );

    return full;
  },
  clear() {
    state = { entries: [] };
    emit();
  },
};
