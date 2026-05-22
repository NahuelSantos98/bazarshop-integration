"use client";

import { useEffect } from "react";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type DetailRow = {
  label: string;
  value: React.ReactNode;
};

type ResourceDetailDialogProps = {
  open: boolean;
  title: string;
  loading: boolean;
  error: string | null;
  rows: DetailRow[];
  extra?: React.ReactNode;
  raw?: unknown;
  onClose: () => void;
};

function JsonBlock({ value }: { value: unknown }) {
  return (
    <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs leading-relaxed">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

export function ResourceDetailDialog({
  open,
  title,
  loading,
  error,
  rows,
  extra,
  raw,
  onClose,
}: ResourceDetailDialogProps) {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resource-detail-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Cerrar detalle"
        onClick={onClose}
      />
      <div
        className={cn(
          "relative z-10 flex w-full max-w-[640px] max-h-[min(85vh,720px)] flex-col",
          "rounded-lg border bg-background shadow-lg"
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b px-4 py-3">
          <h2 id="resource-detail-title" className="text-base font-semibold leading-none">
            {title}
          </h2>
          <Button type="button" size="sm" variant="ghost" onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>

        <div className="overflow-y-auto px-4 py-4 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
              Cargando detalle…
            </div>
          ) : error ? (
            <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 p-3">
              {error}
            </p>
          ) : (
            <>
              <dl className="grid gap-3 text-sm">
                {rows.map((row) => (
                  <div key={row.label} className="grid gap-1 sm:grid-cols-[140px_1fr]">
                    <dt className="text-muted-foreground">{row.label}</dt>
                    <dd className="break-all">{row.value ?? "—"}</dd>
                  </div>
                ))}
              </dl>
              {extra}
              {raw !== undefined ? (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Respuesta completa
                  </p>
                  <JsonBlock value={raw} />
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function formatDateOnly(iso: string | null | undefined) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}
