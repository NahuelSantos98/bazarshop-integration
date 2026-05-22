"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Loader2, Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ListControls } from "@/components/public-api/list-controls";
import {
  formatDateTime,
  ResourceDetailDialog,
} from "@/components/public-api/resource-detail-dialog";
import { fetchRoutesList } from "@/lib/bazar-api";
import { todayIsoDate } from "@/lib/dates";
import { massimpleApi } from "@/lib/massimple-api";
import { useCloseDetailOnTabChange } from "@/lib/tab-context";
import type {
  PaginatedList,
  PublicListView,
  RoutePublic,
  RouteStopPublic,
  RouteStopsList,
  WhoamiResponse,
} from "@/lib/types";

function statusVariant(status: string) {
  if (status === "completed") return "default" as const;
  if (status === "cancelled") return "destructive" as const;
  if (status === "draft") return "secondary" as const;
  return "outline" as const;
}

export function RoutesApiPanel() {
  const [view, setView] = useState<PublicListView>("today");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PaginatedList<RoutePublic> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detail, setDetail] = useState<RoutePublic | null>(null);
  const [stops, setStops] = useState<RouteStopPublic[]>([]);

  const closeDetail = useCallback(() => {
    setDetailOpen(false);
    setDetail(null);
    setStops([]);
    setDetailError(null);
  }, []);

  useCloseDetailOnTabChange("routes-api", detailOpen, closeDetail);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRoutesList(view, page);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Error al cargar rutas");
    } finally {
      setLoading(false);
    }
  }, [view, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    massimpleApi
      .whoami()
      .then(({ data }) => setCompanyId((data as WhoamiResponse).company_id))
      .catch(() => setCompanyId(null));
  }, []);

  const onViewChange = (next: PublicListView) => {
    setView(next);
    setPage(1);
  };

  const openDetail = async (routeId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetail(null);
    setStops([]);

    try {
      const [routeRes, stopsRes] = await Promise.all([
        massimpleApi.getRoute(routeId),
        massimpleApi.getRouteStops(routeId),
      ]);
      setDetail(routeRes.data as RoutePublic);
      setStops((stopsRes.data as RouteStopsList).data ?? []);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : "Error al cargar la ruta"
      );
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Route className="size-5" />
          Ver rutas (+simple)
        </CardTitle>
        <CardDescription>
          Rutas de la empresa asociada a tu API key
          {companyId ? (
            <>
              {" "}
              (<code className="text-xs">{companyId}</code>)
            </>
          ) : null}
          . Por defecto se filtran por salida planificada hoy (
          {todayIsoDate()}).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <ListControls
          view={view}
          onViewChange={onViewChange}
          page={page}
          onPageChange={setPage}
          result={result}
          loading={loading}
          onRefresh={load}
          todayLabel={`Hoy (${todayIsoDate()})`}
        />

        {error && (
          <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 p-3">
            {error}
          </p>
        )}

        {loading && !result ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            Cargando rutas…
          </div>
        ) : result && result.data.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No hay rutas para esta vista.
          </p>
        ) : result ? (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>External ID</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Salida planificada</TableHead>
                  <TableHead>Paradas</TableHead>
                  <TableHead>Asignación</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.data.map((route) => (
                  <TableRow key={route.id}>
                    <TableCell>
                      <code className="text-xs">{route.id}</code>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {route.external_id ?? "—"}
                    </TableCell>
                    <TableCell>{route.name ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(route.status)}>
                        {route.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(route.planned_departure_at)}
                    </TableCell>
                    <TableCell>{route.stops_count ?? "—"}</TableCell>
                    <TableCell>
                      {route.assigned ? (
                        <code className="text-xs">
                          {route.assignment_id ?? "Sí"}
                        </code>
                      ) : (
                        <span className="text-xs text-muted-foreground">No</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openDetail(route.id)}
                      >
                        <Eye className="size-4" />
                        Ver detalle
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : null}

        <ResourceDetailDialog
          open={detailOpen}
          title={detail ? `Ruta ${detail.id}` : "Detalle de la ruta"}
          loading={detailLoading}
          error={detailError}
          onClose={closeDetail}
          rows={
            detail
              ? [
                  { label: "ID", value: <code className="text-xs">{detail.id}</code> },
                  { label: "External ID", value: detail.external_id ?? "—" },
                  { label: "Nombre", value: detail.name ?? "—" },
                  { label: "Estado", value: detail.status },
                  {
                    label: "Salida planificada",
                    value: formatDateTime(detail.planned_departure_at),
                  },
                  { label: "Paradas", value: detail.stops_count ?? "—" },
                  { label: "Progreso", value: detail.progress != null ? `${detail.progress}%` : "—" },
                  {
                    label: "Asignada",
                    value: detail.assigned ? "Sí" : "No",
                  },
                  { label: "Assignment", value: detail.assignment_id ?? "—" },
                  { label: "Driver", value: detail.driver_id ?? "—" },
                  { label: "Vehículo", value: detail.vehicle_id ?? "—" },
                  { label: "Creada", value: formatDateTime(detail.created_at) },
                  { label: "Actualizada", value: formatDateTime(detail.updated_at) },
                ]
              : []
          }
          extra={
            stops.length > 0 ? (
              <div className="space-y-2">
                <p className="text-sm font-medium">Paradas</p>
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>#</TableHead>
                        <TableHead>Shipment</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead>Estado</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stops.map((stop) => (
                        <TableRow key={stop.id}>
                          <TableCell>{stop.sequence}</TableCell>
                          <TableCell>
                            <code className="text-xs">{stop.shipment_id}</code>
                          </TableCell>
                          <TableCell>{stop.stop_type ?? "—"}</TableCell>
                          <TableCell>{stop.status ?? "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            ) : null
          }
          raw={
            detail
              ? {
                  route: detail,
                  stops,
                }
              : undefined
          }
        />
      </CardContent>
    </Card>
  );
}
