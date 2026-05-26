"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Loader2, Pencil, Route, Trash2, Unlink } from "lucide-react";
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
import { ConfirmActionButton } from "@/components/public-api/confirm-action-button";
import { ResourceFormDialog } from "@/components/public-api/resource-form-dialog";
import {
  newIdempotencyKey,
} from "@/components/public-api/pagination-controls";
import {
  formatDateTime,
  ResourceDetailDialog,
} from "@/components/public-api/resource-detail-dialog";
import { Label } from "@/components/ui/label";
import {
  deleteRoute,
  fetchAvailableShipments,
  fetchRoutesList,
  unassignRoute,
  updateRoute,
} from "@/lib/bazar-api";
import { todayIsoDate } from "@/lib/dates";
import { massimpleApi } from "@/lib/massimple-api";
import { useCloseDetailOnTabChange } from "@/lib/tab-context";
import type {
  PaginatedList,
  PublicListView,
  RoutePublic,
  RouteStopPublic,
  RouteStopsList,
  ShipmentPublic,
  WhoamiResponse,
} from "@/lib/types";

function uniqueShipmentIds(stops: RouteStopPublic[]) {
  return [...new Set(stops.map((stop) => stop.shipment_id).filter(Boolean))];
}

function canEditRoute(route: RoutePublic) {
  return (
    (route.status === "draft" || route.status === "optimized") &&
    !route.assigned &&
    !route.assignment_id
  );
}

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
  const [unassigningId, setUnassigningId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<RoutePublic | null>(null);
  const [editStops, setEditStops] = useState<RouteStopPublic[]>([]);
  const [availableShipments, setAvailableShipments] = useState<ShipmentPublic[]>([]);
  const [removeShipmentIds, setRemoveShipmentIds] = useState<string[]>([]);
  const [addShipmentIds, setAddShipmentIds] = useState<string[]>([]);

  const canUnassignRoute = (route: RoutePublic) =>
    route.assigned === true || route.status === "assigned";

  const canDeleteRoute = (route: RoutePublic) =>
    (route.status === "draft" || route.status === "optimized") &&
    !route.assigned &&
    !route.assignment_id;

  const closeDetail = useCallback(() => {
    setDetailOpen(false);
    setDetail(null);
    setStops([]);
    setDetailError(null);
  }, []);

  const closeEdit = useCallback(() => {
    setEditOpen(false);
    setEditTarget(null);
    setEditStops([]);
    setAvailableShipments([]);
    setRemoveShipmentIds([]);
    setAddShipmentIds([]);
    setEditError(null);
  }, []);

  useCloseDetailOnTabChange("routes-api", detailOpen || editOpen, () => {
    closeDetail();
    closeEdit();
  });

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

  const openEdit = async (routeId: string) => {
    setEditOpen(true);
    setEditLoading(true);
    setEditError(null);
    setEditTarget(null);
    setEditStops([]);
    setAvailableShipments([]);
    setRemoveShipmentIds([]);
    setAddShipmentIds([]);

    try {
      const [routeRes, stopsRes, availableList] = await Promise.all([
        massimpleApi.getRoute(routeId),
        massimpleApi.getRouteStops(routeId),
        fetchAvailableShipments(),
      ]);
      const route = routeRes.data as RoutePublic;
      if (!canEditRoute(route)) {
        throw new Error("Esta ruta no se puede editar en su estado actual");
      }
      setEditTarget(route);
      setEditStops((stopsRes.data as RouteStopsList).data ?? []);
      setAvailableShipments(availableList);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Error al cargar la ruta"
      );
    } finally {
      setEditLoading(false);
    }
  };

  const toggleRemoveShipment = (shipmentId: string) => {
    setRemoveShipmentIds((current) =>
      current.includes(shipmentId)
        ? current.filter((id) => id !== shipmentId)
        : [...current, shipmentId]
    );
  };

  const toggleAddShipment = (shipmentId: string) => {
    setAddShipmentIds((current) =>
      current.includes(shipmentId)
        ? current.filter((id) => id !== shipmentId)
        : [...current, shipmentId]
    );
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    if (!removeShipmentIds.length && !addShipmentIds.length) {
      setEditError("Seleccioná envíos para agregar o quitar");
      return;
    }

    setEditSaving(true);
    setEditError(null);
    try {
      const body: Record<string, string[]> = {};
      if (removeShipmentIds.length) body.remove_shipment_ids = removeShipmentIds;
      if (addShipmentIds.length) body.add_shipment_ids = addShipmentIds;

      await updateRoute(editTarget.id, body);
      closeEdit();
      if (detail?.id === editTarget.id) await openDetail(editTarget.id);
      await load();
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Error al actualizar la ruta"
      );
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteRoute = async (routeId: string) => {
    setDeletingId(routeId);
    setActionError(null);
    try {
      await deleteRoute(routeId);
      if (detail?.id === routeId) closeDetail();
      await load();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Error al eliminar ruta"
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleUnassignRoute = async (routeId: string) => {
    setUnassigningId(routeId);
    setActionError(null);
    try {
      await unassignRoute(routeId, newIdempotencyKey("route-unassign"));
      if (detail?.id === routeId) closeDetail();
      await load();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Error al desasignar ruta"
      );
    } finally {
      setUnassigningId(null);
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
          {todayIsoDate()}). Eliminá con{" "}
          <code className="text-xs">DELETE /routes/{"{id}"}</code> solo si está en{" "}
          <code className="text-xs">draft</code> u <code className="text-xs">optimized</code>{" "}
          sin assignment. Editá paradas con{" "}
          <code className="text-xs">PATCH /routes/{"{id}"}</code> (agregar/quitar envíos).
          Desasigná el vínculo ruta ↔ assignment con{" "}
          <code className="text-xs">POST /routes/{"{id}"}/unassign</code> antes de borrar si
          está asignada.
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

        {actionError && (
          <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 p-3">
            {actionError}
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
                      <div className="flex flex-wrap justify-end gap-2">
                        {canEditRoute(route) && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(route.id)}
                          >
                            <Pencil className="size-4" />
                            Editar
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openDetail(route.id)}
                        >
                          <Eye className="size-4" />
                          Ver detalle
                        </Button>
                        {canUnassignRoute(route) && (
                          <ConfirmActionButton
                            label="Desasignar ruta"
                            confirmMessage={`¿Quitar la ruta ${route.name || route.id} de su assignment? El chofer y el vehículo siguen asignados.`}
                            loading={unassigningId === route.id}
                            disabled={Boolean(
                              (unassigningId && unassigningId !== route.id) ||
                              (deletingId && deletingId !== route.id)
                            )}
                            icon={<Unlink className="size-4" />}
                            onConfirm={() => handleUnassignRoute(route.id)}
                          />
                        )}
                        {canDeleteRoute(route) && (
                          <ConfirmActionButton
                            label="Eliminar ruta"
                            confirmMessage={`¿Eliminar la ruta ${route.name || route.id}? Los envíos vuelven a estar disponibles.`}
                            loading={deletingId === route.id}
                            disabled={Boolean(
                              (deletingId && deletingId !== route.id) ||
                              (unassigningId && unassigningId !== route.id)
                            )}
                            icon={<Trash2 className="size-4" />}
                            variant="destructive"
                            onConfirm={() => handleDeleteRoute(route.id)}
                          />
                        )}
                      </div>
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

        <ResourceFormDialog
          open={editOpen}
          title={editTarget ? `Editar ruta ${editTarget.id}` : "Editar ruta"}
          description="Agregá envíos disponibles (pending) o quitá los que no estén completados ni en tránsito."
          saving={editSaving}
          error={editError}
          onClose={closeEdit}
          onSubmit={saveEdit}
        >
          {editLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
              Cargando…
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label>Envíos en la ruta (marcá para quitar)</Label>
                {uniqueShipmentIds(editStops).length === 0 ? (
                  <p className="text-sm text-muted-foreground">No hay envíos en la ruta.</p>
                ) : (
                  <div className="max-h-40 space-y-2 overflow-y-auto rounded-md border p-3">
                    {uniqueShipmentIds(editStops).map((shipmentId) => (
                      <label
                        key={shipmentId}
                        className="flex items-start gap-2 text-sm cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={removeShipmentIds.includes(shipmentId)}
                          onChange={() => toggleRemoveShipment(shipmentId)}
                          className="mt-1"
                        />
                        <span>
                          <code className="text-xs">{shipmentId}</code>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>Envíos disponibles (marcá para agregar)</Label>
                {availableShipments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No hay envíos disponibles sin ruta.
                  </p>
                ) : (
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded-md border p-3">
                    {availableShipments.map((shipment) => (
                      <label
                        key={shipment.id}
                        className="flex items-start gap-2 text-sm cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={addShipmentIds.includes(shipment.id)}
                          onChange={() => toggleAddShipment(shipment.id)}
                          className="mt-1"
                        />
                        <span>
                          <code className="text-xs">{shipment.id}</code>
                          {shipment.external_id ? (
                            <span className="ml-2 text-muted-foreground">
                              ({shipment.external_id})
                            </span>
                          ) : null}
                          <span className="block text-muted-foreground">
                            {shipment.destination?.name ?? shipment.content ?? "—"}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </ResourceFormDialog>
      </CardContent>
    </Card>
  );
}
