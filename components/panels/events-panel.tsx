"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  History,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { formatDateTime } from "@/components/public-api/resource-detail-dialog";
import { fetchEvents } from "@/lib/bazar-api";
import type { EventPublic } from "@/lib/types";

const DRIVER_TRACKING_TYPES =
  "route.stop.status_changed,shipment.status_changed,route.optimized,route.status_changed";

const PRESET_TYPES = [
  { label: "Seguimiento chofer", value: DRIVER_TRACKING_TYPES },
  { label: "Envíos", value: "shipment.created,shipment.updated,shipment.status_changed" },
  { label: "Rutas", value: "route.created,route.optimized,route.status_changed" },
  { label: "Todos (sin filtro)", value: "" },
] as const;

function JsonBlock({ value }: { value: unknown }) {
  return (
    <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs leading-relaxed">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

export function EventsPanel() {
  const [events, setEvents] = useState<EventPublic[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [cursorStack, setCursorStack] = useState<(string | undefined)[]>([
    undefined,
  ]);
  const [pageIndex, setPageIndex] = useState(0);

  const [typesInput, setTypesInput] = useState(DRIVER_TRACKING_TYPES);
  const [limitInput, setLimitInput] = useState("50");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadPage = useCallback(
    async (after: string | undefined, resetStack = false) => {
      setLoading(true);
      setError(null);
      try {
        const types = typesInput.trim();
        const limit = limitInput.trim() || "50";
        const result = await fetchEvents({
          after,
          types: types || undefined,
          limit,
        });
        setEvents(result.events);
        setNextCursor(result.next_cursor);
        if (resetStack) {
          setCursorStack([undefined]);
          setPageIndex(0);
        }
      } catch (err) {
        setEvents([]);
        setNextCursor(null);
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    },
    [typesInput, limitInput]
  );

  useEffect(() => {
    void loadPage(undefined, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load only
  }, []);

  const refresh = () => {
    const after = cursorStack[pageIndex];
    void loadPage(after);
  };

  const applyFilters = () => {
    void loadPage(undefined, true);
  };

  const goNext = () => {
    if (!nextCursor) return;
    const newStack = [...cursorStack.slice(0, pageIndex + 1), nextCursor];
    setCursorStack(newStack);
    setPageIndex(pageIndex + 1);
    void loadPage(nextCursor);
  };

  const goPrev = () => {
    if (pageIndex <= 0) return;
    const newIndex = pageIndex - 1;
    setPageIndex(newIndex);
    void loadPage(cursorStack[newIndex]);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <History className="size-5" />
            Eventos (+simple)
          </CardTitle>
          <CardDescription>
            Polling de <code className="text-xs">GET /v1/events</code> (
            <code className="text-xs">events:read</code>). Lista lo que emitió
            +simple aunque el webhook falle. Retención 30 días, paginación por
            cursor.
          </CardDescription>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={refresh}
          disabled={loading}
        >
          <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} />
          Actualizar
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="events-types">Tipos (coma-separados, vacío = todos)</Label>
            <Input
              id="events-types"
              value={typesInput}
              onChange={(e) => setTypesInput(e.target.value)}
              placeholder="shipment.status_changed,route.stop.status_changed"
            />
            <div className="flex flex-wrap gap-2">
              {PRESET_TYPES.map((preset) => (
                <Button
                  key={preset.label}
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setTypesInput(preset.value)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="events-limit">Límite por página (1–200)</Label>
            <Input
              id="events-limit"
              type="number"
              min={1}
              max={200}
              value={limitInput}
              onChange={(e) => setLimitInput(e.target.value)}
            />
            <Button type="button" size="sm" onClick={applyFilters} disabled={loading}>
              Aplicar filtros
            </Button>
          </div>
        </div>

        <Collapsible>
          <CollapsibleTrigger className="text-xs font-medium underline">
            Cómo probar este tab
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2 space-y-2 text-sm text-muted-foreground">
            <ol className="list-decimal list-inside space-y-1">
              <li>
                Tu API key debe tener scope{" "}
                <code className="text-xs">events:read</code> (Dashboard →
                Integraciones → API Keys).
              </li>
              <li>
                Dispará un evento: creá un envío en <strong>Catálogo</strong> o
                editá uno en <strong>Ver órdenes</strong> (
                <code className="text-xs">shipment.created</code> /{" "}
                <code className="text-xs">shipment.updated</code>).
              </li>
              <li>
                O completá paradas en la DriverApp (
                <code className="text-xs">route.stop.status_changed</code>).
              </li>
              <li>
                Volvé acá → <strong>Aplicar filtros</strong> o{" "}
                <strong>Actualizar</strong>. Compará con el tab{" "}
                <strong>Webhooks</strong> (push) vs este tab (pull).
              </li>
            </ol>
            <p>
              Si ves <strong>403</strong>, falta el scope. Si la lista está vacía,
              probá sin filtro de tipos o revisá el tab <strong>Log API</strong>.
            </p>
          </CollapsibleContent>
        </Collapsible>

        {error && (
          <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 p-3">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            {loading
              ? "Cargando…"
              : `${events.length} evento${events.length === 1 ? "" : "s"} en esta página`}
            {nextCursor ? " · hay más páginas" : ""}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={goPrev}
              disabled={loading || pageIndex <= 0}
            >
              <ChevronLeft className="size-4" />
              Anterior
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={goNext}
              disabled={loading || !nextCursor}
            >
              Siguiente
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>

        {loading && events.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            Consultando +simple…
          </div>
        ) : events.length > 0 ? (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hora</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>ID</TableHead>
                  <TableHead className="w-[80px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="text-xs whitespace-nowrap">
                      {formatDateTime(event.time)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {event.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <code className="text-xs">{event.id}</code>
                    </TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setExpandedId(expandedId === event.id ? null : event.id)
                        }
                      >
                        <Eye className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          !error && (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Sin eventos para estos filtros. Dispará una acción en +simple y
              volvé a cargar.
            </p>
          )
        )}

        {expandedId && (
          <div className="space-y-2 rounded-md border p-3">
            <p className="text-sm font-medium">Payload completo</p>
            <JsonBlock
              value={events.find((event) => event.id === expandedId) ?? null}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
