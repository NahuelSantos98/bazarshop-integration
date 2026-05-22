"use client";

import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PaginatedList } from "@/lib/types";
import { cn } from "@/lib/utils";

type PaginationControlsProps = {
  page: number;
  onPageChange: (page: number) => void;
  result: PaginatedList<unknown> | null;
  loading: boolean;
  onRefresh: () => void;
};

export function PaginationControls({
  page,
  onPageChange,
  result,
  loading,
  onRefresh,
}: PaginationControlsProps) {
  const totalPages = result
    ? Math.max(1, Math.ceil(result.total / result.limit))
    : 1;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      {result ? (
        <p className="text-sm text-muted-foreground">
          {result.total} resultado{result.total === 1 ? "" : "s"} · página{" "}
          {result.page} de {totalPages}
        </p>
      ) : (
        <span />
      )}
      <div className="flex flex-wrap items-center gap-2">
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

function newIdempotencyKey(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export { newIdempotencyKey };
