"use client";

import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { PaginatedList, PublicListView } from "@/lib/types";
import { cn } from "@/lib/utils";

type ListControlsProps = {
  view: PublicListView;
  onViewChange: (view: PublicListView) => void;
  page: number;
  onPageChange: (page: number) => void;
  result: PaginatedList<unknown> | null;
  loading: boolean;
  onRefresh: () => void;
  todayLabel?: string;
};

export function ListControls({
  view,
  onViewChange,
  page,
  onPageChange,
  result,
  loading,
  onRefresh,
  todayLabel = "Hoy",
}: ListControlsProps) {
  const totalPages = result
    ? Math.max(1, Math.ceil(result.total / result.limit))
    : 1;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        <Label htmlFor="list-view">Vista</Label>
        <select
          id="list-view"
          value={view}
          onChange={(e) => onViewChange(e.target.value as PublicListView)}
          disabled={loading}
          className={cn(
            "flex h-10 w-full min-w-[220px] rounded-md border border-input bg-background px-3 py-2 text-sm",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50"
          )}
        >
          <option value="today">{todayLabel}</option>
          <option value="all">Todos (paginado)</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {result && (
          <p className="text-sm text-muted-foreground">
            {result.total} resultado{result.total === 1 ? "" : "s"} · página{" "}
            {result.page} de {totalPages}
          </p>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw className={cn("size-4", loading && "animate-spin")} />
          Actualizar
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onPageChange(page - 1)}
          disabled={loading || page <= 1}
        >
          <ChevronLeft className="size-4" />
          Anterior
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onPageChange(page + 1)}
          disabled={loading || !result?.has_more}
        >
          Siguiente
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
