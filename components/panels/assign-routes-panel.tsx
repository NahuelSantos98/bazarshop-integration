"use client";

import { useCallback, useEffect, useState } from "react";
import { Link2, Loader2 } from "lucide-react";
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
  assignRouteToAssignment,
  fetchAssignableRoutes,
  fetchAssignmentsWithoutRoute,
} from "@/lib/bazar-api";
import type { AssignmentPublic, RoutePublic } from "@/lib/types";

export function AssignRoutesPanel() {
  const [assignments, setAssignments] = useState<AssignmentPublic[]>([]);
  const [routes, setRoutes] = useState<RoutePublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assignmentId, setAssignmentId] = useState("");
  const [routeId, setRouteId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastSuccess, setLastSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pendingAssignments, availableRoutes] = await Promise.all([
        fetchAssignmentsWithoutRoute(),
        fetchAssignableRoutes(),
      ]);
      setAssignments(pendingAssignments);
      setRoutes(availableRoutes);
      setAssignmentId((prev) => {
        if (prev && pendingAssignments.some((a) => a.id === prev)) return prev;
        return pendingAssignments[0]?.id ?? "";
      });
      setRouteId((prev) => {
        if (prev && availableRoutes.some((r) => r.id === prev)) return prev;
        return availableRoutes[0]?.id ?? "";
      });
    } catch (err) {
      setAssignments([]);
      setRoutes([]);
      setError(err instanceof Error ? err.message : "Error al cargar datos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const assignRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignmentId || !routeId) return;

    setSubmitting(true);
    setSubmitError(null);
    setLastSuccess(null);

    try {
      const updated = await assignRouteToAssignment(assignmentId, routeId);
      setLastSuccess(
        `Ruta ${routeId} asignada a ${updated.id} (conductor ${updated.driver_id}, vehículo ${updated.vehicle_id})`
      );
      await load();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Error al asignar la ruta"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Link2 className="size-5" />
          Asignar rutas (+simple)
        </CardTitle>
        <CardDescription>
          Vinculá una ruta libre a una asignación activa de conductor + vehículo
          sin ruta, con{" "}
          <code className="text-xs">PATCH /assignments/{"{id}"}</code> (
          <code className="text-xs">route_id</code>).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            Cargando asignaciones y rutas…
          </div>
        ) : error ? (
          <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 p-3">
            {error}
          </p>
        ) : (
          <>
            {lastSuccess && (
              <p className="text-sm text-green-700 dark:text-green-400 rounded-md border border-green-200 dark:border-green-900 bg-green-50 dark:bg-green-950/30 p-3">
                {lastSuccess}
              </p>
            )}

            <form
              onSubmit={assignRoute}
              className="grid gap-4 rounded-md border bg-muted/20 p-4 sm:grid-cols-2"
            >
              <div className="space-y-2">
                <Label htmlFor="assign-route-assignment">Asignación</Label>
                <select
                  id="assign-route-assignment"
                  value={assignmentId}
                  onChange={(e) => setAssignmentId(e.target.value)}
                  required
                  disabled={assignments.length === 0 || submitting}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Seleccionar…</option>
                  {assignments.map((assignment) => (
                    <option key={assignment.id} value={assignment.id}>
                      {assignment.id} · {assignment.driver_id} +{" "}
                      {assignment.vehicle_id}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="assign-route-route">Ruta</Label>
                <select
                  id="assign-route-route"
                  value={routeId}
                  onChange={(e) => setRouteId(e.target.value)}
                  required
                  disabled={routes.length === 0 || submitting}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Seleccionar…</option>
                  {routes.map((route) => (
                    <option key={route.id} value={route.id}>
                      {route.name || route.external_id || route.id} ({route.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={load}
                  disabled={submitting}
                >
                  Actualizar listas
                </Button>
                <Button
                  type="submit"
                  disabled={
                    submitting ||
                    !assignmentId ||
                    !routeId ||
                    assignments.length === 0 ||
                    routes.length === 0
                  }
                >
                  {submitting ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Link2 />
                  )}
                  {submitting ? "Asignando…" : "Asignar ruta"}
                </Button>
              </div>
            </form>

            {submitError && (
              <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 p-3">
                {submitError}
              </p>
            )}

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2">
                <h3 className="text-sm font-medium">
                  Asignaciones sin ruta ({assignments.length})
                </h3>
                {assignments.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center rounded-md border">
                    No hay asignaciones activas pendientes de ruta. Creá una en
                    la pestaña Asignaciones (sin ruta).
                  </p>
                ) : (
                  <div className="rounded-md border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Conductor</TableHead>
                          <TableHead>Vehículo</TableHead>
                          <TableHead>Estado</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {assignments.map((assignment) => (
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
                              <Badge variant="outline">{assignment.status}</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-medium">
                  Rutas disponibles ({routes.length})
                </h3>
                {routes.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center rounded-md border">
                    No hay rutas libres. Creá una desde Despacho o Ver rutas.
                  </p>
                ) : (
                  <div className="rounded-md border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Nombre</TableHead>
                          <TableHead>Estado</TableHead>
                          <TableHead>Paradas</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {routes.map((route) => (
                          <TableRow key={route.id}>
                            <TableCell>
                              <code className="text-xs">{route.id}</code>
                            </TableCell>
                            <TableCell>{route.name ?? route.external_id ?? "—"}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{route.status}</Badge>
                            </TableCell>
                            <TableCell>{route.stops_count ?? "—"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
