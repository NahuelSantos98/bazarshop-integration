"use client";

import { useCallback, useEffect, useState } from "react";
import { ClipboardList, Eye, Loader2, Plus, Trash2, Unlink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  formatDateTime,
  ResourceDetailDialog,
} from "@/components/public-api/resource-detail-dialog";
import {
  newIdempotencyKey,
  PaginationControls,
} from "@/components/public-api/pagination-controls";
import { ConfirmActionButton } from "@/components/public-api/confirm-action-button";
import {
  deleteAssignment,
  fetchAssignableRoutes,
  fetchAssignmentsList,
  fetchAvailableDrivers,
  fetchAvailableVehicles,
  unassignAssignment,
} from "@/lib/bazar-api";
import { massimpleApi } from "@/lib/massimple-api";
import { useCloseDetailOnTabChange } from "@/lib/tab-context";
import type {
  AssignmentPublic,
  DriverPublic,
  PaginatedList,
  RoutePublic,
  VehiclePublic,
} from "@/lib/types";

export function AssignmentsPanel() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PaginatedList<AssignmentPublic> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detail, setDetail] = useState<AssignmentPublic | null>(null);

  const [drivers, setDrivers] = useState<DriverPublic[]>([]);
  const [vehicles, setVehicles] = useState<VehiclePublic[]>([]);
  const [routes, setRoutes] = useState<RoutePublic[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [driverId, setDriverId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [routeId, setRouteId] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);
  const [actionKind, setActionKind] = useState<"unassign" | "delete" | null>(
    null
  );
  const [actionError, setActionError] = useState<string | null>(null);

  const ACTIVE_ASSIGNMENT_STATUSES = ["active", "assignedToRoute"];
  const DELETABLE_ASSIGNMENT_STATUSES = ["unassigned", "cancelled"];

  const closeDetail = useCallback(() => {
    setDetailOpen(false);
    setDetail(null);
    setDetailError(null);
  }, []);

  useCloseDetailOnTabChange("assignments", detailOpen, closeDetail);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await fetchAssignmentsList(page));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Error al cargar asignaciones");
    } finally {
      setLoading(false);
    }
  }, [page]);

  const loadOptions = useCallback(async () => {
    setOptionsLoading(true);
    try {
      const [availableDrivers, availableVehicles, assignableRoutes] =
        await Promise.all([
          fetchAvailableDrivers(),
          fetchAvailableVehicles(),
          fetchAssignableRoutes(),
        ]);
      setDrivers(availableDrivers);
      setVehicles(availableVehicles);
      setRoutes(assignableRoutes);
      setDriverId((prev) => prev || availableDrivers[0]?.id || "");
      setVehicleId((prev) => prev || availableVehicles[0]?.id || "");
      setRouteId((prev) => prev || assignableRoutes[0]?.id || "");
    } catch {
      setDrivers([]);
      setVehicles([]);
      setRoutes([]);
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (formOpen) loadOptions();
  }, [formOpen, loadOptions]);

  const createAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverId || !vehicleId) return;

    setCreating(true);
    setCreateError(null);
    setLastCreatedId(null);

    const body: Record<string, string> = {
      external_id: `bazar-asg-${Date.now()}`,
      driver_id: driverId,
      vehicle_id: vehicleId,
    };
    if (routeId) body.route_id = routeId;

    try {
      const { data } = await massimpleApi.createAssignment(
        body,
        newIdempotencyKey("assignment")
      );
      const assignment = data as AssignmentPublic;
      setLastCreatedId(assignment.id);
      setFormOpen(false);
      setPage(1);
      await load();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Error al crear asignación"
      );
    } finally {
      setCreating(false);
    }
  };

  const openDetail = async (assignmentId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetail(null);
    try {
      const { data } = await massimpleApi.getAssignment(assignmentId);
      setDetail(data as AssignmentPublic);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : "Error al cargar asignación"
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const handleUnassign = async (assignmentId: string) => {
    setActionId(assignmentId);
    setActionKind("unassign");
    setActionError(null);
    try {
      await unassignAssignment(
        assignmentId,
        newIdempotencyKey("assignment-unassign")
      );
      if (detail?.id === assignmentId) closeDetail();
      await load();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Error al desasignar"
      );
    } finally {
      setActionId(null);
      setActionKind(null);
    }
  };

  const handleDelete = async (assignmentId: string) => {
    setActionId(assignmentId);
    setActionKind("delete");
    setActionError(null);
    try {
      await deleteAssignment(assignmentId);
      if (detail?.id === assignmentId) closeDetail();
      await load();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Error al eliminar asignación"
      );
    } finally {
      setActionId(null);
      setActionKind(null);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="size-5" />
            Asignaciones (+simple)
          </CardTitle>
          <CardDescription>
            Asigná conductor + vehículo o eliminá con{" "}
            <code className="text-xs">POST /assignments</code> y{" "}
            <code className="text-xs">DELETE /assignments/{"{id}"}</code>.{" "}
            <code className="text-xs">POST /assignments/{"{id}"}/unassign</code> solo
            sin ruta vinculada; si hay ruta, primero Desasignar ruta en la pestaña Rutas.
          </CardDescription>
        </div>
        <Collapsible open={formOpen} onOpenChange={setFormOpen}>
          <CollapsibleTrigger asChild>
            <Button size="sm" variant={formOpen ? "ghost" : "default"}>
              {formOpen ? <X /> : <Plus />}
              {formOpen ? "Cancelar" : "Nueva asignación"}
            </Button>
          </CollapsibleTrigger>
        </Collapsible>
      </CardHeader>

      <Collapsible open={formOpen} onOpenChange={setFormOpen}>
        <CollapsibleContent>
          <CardContent className="border-t bg-muted/30 pt-6">
            {optionsLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                <Loader2 className="size-4 animate-spin" />
                Cargando conductores, vehículos y rutas…
              </div>
            ) : (
              <form onSubmit={createAssignment} className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="asg-driver">Conductor</Label>
                  <select
                    id="asg-driver"
                    value={driverId}
                    onChange={(e) => setDriverId(e.target.value)}
                    required
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">Seleccionar…</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="asg-vehicle">Vehículo</Label>
                  <select
                    id="asg-vehicle"
                    value={vehicleId}
                    onChange={(e) => setVehicleId(e.target.value)}
                    required
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">Seleccionar…</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.plate || v.license_plate} ({v.id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="asg-route">Ruta (opcional)</Label>
                  <select
                    id="asg-route"
                    value={routeId}
                    onChange={(e) => setRouteId(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">Sin ruta</option>
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name || r.external_id || r.id} ({r.status})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <Button
                    type="submit"
                    disabled={creating || !driverId || !vehicleId}
                  >
                    {creating ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Plus />
                    )}
                    {creating ? "Creando…" : "Crear asignación"}
                  </Button>
                </div>
              </form>
            )}
            {createError && (
              <p className="mt-3 text-sm text-destructive">{createError}</p>
            )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>

      <CardContent className="space-y-4">
        {lastCreatedId && (
          <p className="text-sm text-green-700 dark:text-green-400 rounded-md border border-green-200 dark:border-green-900 bg-green-50 dark:bg-green-950/30 p-3">
            Asignación creada: <code className="text-xs">{lastCreatedId}</code>
          </p>
        )}

        <PaginationControls
          page={page}
          onPageChange={setPage}
          result={result}
          loading={loading}
          onRefresh={load}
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
            Cargando asignaciones…
          </div>
        ) : result && result.data.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No hay asignaciones. Creá conductor y vehículo primero, luego
            asignalos acá.
          </p>
        ) : result ? (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Conductor</TableHead>
                  <TableHead>Vehículo</TableHead>
                  <TableHead>Ruta</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.data.map((assignment) => (
                  <TableRow key={assignment.id}>
                    <TableCell>
                      <code className="text-xs">{assignment.id}</code>
                    </TableCell>
                    <TableCell>
                      <code className="text-xs">{assignment.driver_id}</code>
                    </TableCell>
                    <TableCell>
                      <code className="text-xs">{assignment.vehicle_id}</code>
                    </TableCell>
                    <TableCell>
                      {assignment.route_id ? (
                        <code className="text-xs">{assignment.route_id}</code>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{assignment.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openDetail(assignment.id)}
                        >
                          <Eye className="size-4" />
                          Ver detalle
                        </Button>
                        {ACTIVE_ASSIGNMENT_STATUSES.includes(assignment.status) &&
                          !assignment.route_id && (
                          <ConfirmActionButton
                            label="Desasignar chofer"
                            confirmMessage={`¿Desasignar conductor y vehículo de ${assignment.id}?`}
                            loading={
                              actionId === assignment.id &&
                              actionKind === "unassign"
                            }
                            disabled={Boolean(actionId && actionId !== assignment.id)}
                            icon={<Unlink className="size-4" />}
                            onConfirm={() => handleUnassign(assignment.id)}
                          />
                        )}
                        {DELETABLE_ASSIGNMENT_STATUSES.includes(assignment.status) && (
                          <ConfirmActionButton
                            label="Eliminar"
                            confirmMessage={`¿Eliminar la asignación ${assignment.id}?`}
                            loading={
                              actionId === assignment.id &&
                              actionKind === "delete"
                            }
                            disabled={Boolean(actionId && actionId !== assignment.id)}
                            variant="destructive"
                            icon={<Trash2 className="size-4" />}
                            onConfirm={() => handleDelete(assignment.id)}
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
          title={detail ? `Asignación ${detail.id}` : "Detalle de la asignación"}
          loading={detailLoading}
          error={detailError}
          onClose={closeDetail}
          rows={
            detail
              ? [
                  { label: "ID", value: <code className="text-xs">{detail.id}</code> },
                  { label: "External ID", value: detail.external_id ?? "—" },
                  { label: "Conductor", value: detail.driver_id },
                  { label: "Vehículo", value: detail.vehicle_id },
                  { label: "Ruta", value: detail.route_id ?? "—" },
                  { label: "Estado", value: detail.status },
                  { label: "CD", value: detail.distribution_center_id ?? "—" },
                  { label: "Inicio", value: formatDateTime(detail.start_date) },
                  { label: "Fin", value: formatDateTime(detail.end_date) },
                  { label: "Creada", value: formatDateTime(detail.created_at) },
                  { label: "Actualizada", value: formatDateTime(detail.updated_at) },
                ]
              : []
          }
          raw={detail ?? undefined}
        />
      </CardContent>
    </Card>
  );
}
