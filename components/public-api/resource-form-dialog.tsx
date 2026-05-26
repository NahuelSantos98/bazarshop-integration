"use client";

import { useEffect } from "react";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ResourceFormDialogProps = {
  open: boolean;
  title: string;
  description?: string;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (event: React.FormEvent) => void;
  submitLabel?: string;
  children: React.ReactNode;
};

export function ResourceFormDialog({
  open,
  title,
  description,
  saving,
  error,
  onClose,
  onSubmit,
  submitLabel = "Guardar cambios",
  children,
}: ResourceFormDialogProps) {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !saving) onClose();
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, saving]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resource-form-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Cerrar formulario"
        onClick={() => {
          if (!saving) onClose();
        }}
      />
      <div
        className={cn(
          "relative z-10 flex w-full max-w-[640px] max-h-[min(85vh,720px)] flex-col",
          "rounded-lg border bg-background shadow-lg"
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b px-4 py-3">
          <div>
            <h2 id="resource-form-title" className="text-base font-semibold leading-none">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
          <Button type="button" size="sm" variant="ghost" disabled={saving} onClick={onClose}>
            <X className="size-4" />
          </Button>
        </div>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="overflow-y-auto px-4 py-4 space-y-4">{children}</div>
          <div className="border-t px-4 py-3 space-y-3">
            {error ? (
              <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 p-3">
                {error}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="animate-spin" /> : null}
                {saving ? "Guardando…" : submitLabel}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
