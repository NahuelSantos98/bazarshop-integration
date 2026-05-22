"use client";

import { useCallback, useEffect, useState } from "react";
import { Car, Eye, Loader2, Plus, X } from "lucide-react";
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
import {
  formatDateTime,
  ResourceDetailDialog,
} from "@/components/public-api/resource-detail-dialog";
import {
  newIdempotencyKey,
  PaginationControls,
} from "@/components/public-api/pagination-controls";
import { fetchVehiclesList } from "@/lib/bazar-api";
import { massimpleApi } from "@/lib/massimple-api";
import { useCloseDetailOnTabChange } from "@/lib/tab-context";
import type { PaginatedList, VehiclePublic } from "@/lib/types";

const VEHICLE_TYPES = ["pickup", "van", "truck", "motorcycle"] as const;

export function VehiclesPanel() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PaginatedList<VehiclePublic> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [lastCreatedId, setLastCreatedId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detail, setDetail] = useState<VehiclePublic | null>(null);

  const [plate, setPlate] = useState("");
  const [type, setType] = useState<(typeof VEHICLE_TYPES)[number]>("van");
  const [brand, setBrand] = useState("Fiat");
  const [model, setModel] = useState("Fiorino");

  const closeDetail = useCallback(() => {
    setDetailOpen(false);
    setDetail(null);
    setDetailError(null);
  }, []);

  useCloseDetailOnTabChange("vehicles", detailOpen, closeDetail);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await fetchVehiclesList(page));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Error al cargar vehículos");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setPlate("");
    setType("van");
    setBrand("Fiat");
    setModel("Fiorino");
    setCreateError(null);
  };

  const createVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plate.trim()) return;

    setCreating(true);
    setCreateError(null);
    setLastCreatedId(null);

    const body = {
      external_id: `bazar-veh-${Date.now()}`,
      plate: plate.trim().toUpperCase(),
      type,
      brand: brand.trim() || undefined,
      model: model.trim() || undefined,
    };

    try {
      const { data } = await massimpleApi.createVehicle(
        body,
        newIdempotencyKey("vehicle")
      );
      const vehicle = data as VehiclePublic;
      setLastCreatedId(vehicle.id);
      resetForm();
      setFormOpen(false);
      setPage(1);
      await load();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Error al crear vehículo"
      );
    } finally {
      setCreating(false);
    }
  };

  const openDetail = async (vehicleId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetail(null);
    try {
      const { data } = await massimpleApi.getVehicle(vehicleId);
      setDetail(data as VehiclePublic);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : "Error al cargar vehículo"
      );
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Car className="size-5" />
            Vehículos (+simple)
          </CardTitle>
          <CardDescription>
            Creá y listá vehículos con{" "}
            <code className="text-xs">POST /vehicles</code> y{" "}
            <code className="text-xs">GET /vehicles</code>.
          </CardDescription>
        </div>
        <Collapsible open={formOpen} onOpenChange={setFormOpen}>
          <CollapsibleTrigger asChild>
            <Button size="sm" variant={formOpen ? "ghost" : "default"}>
              {formOpen ? <X /> : <Plus />}
              {formOpen ? "Cancelar" : "Nuevo vehículo"}
            </Button>
          </CollapsibleTrigger>
        </Collapsible>
      </CardHeader>

      <Collapsible open={formOpen} onOpenChange={setFormOpen}>
        <CollapsibleContent>
          <CardContent className="border-t bg-muted/30 pt-6">
            <form onSubmit={createVehicle} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="vehicle-plate">Patente</Label>
                <Input
                  id="vehicle-plate"
                  value={plate}
                  onChange={(e) => setPlate(e.target.value)}
                  placeholder="AB123CD"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vehicle-type">Tipo</Label>
                <select
                  id="vehicle-type"
                  value={type}
                  onChange={(e) =>
                    setType(e.target.value as (typeof VEHICLE_TYPES)[number])
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {VEHICLE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="vehicle-brand">Marca</Label>
                <Input
                  id="vehicle-brand"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vehicle-model">Modelo</Label>
                <Input
                  id="vehicle-model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit" disabled={creating}>
                  {creating ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Plus />
                  )}
                  {creating ? "Creando…" : "Crear vehículo"}
                </Button>
              </div>
            </form>
            {createError && (
              <p className="mt-3 text-sm text-destructive">{createError}</p>
            )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>

      <CardContent className="space-y-4">
        {lastCreatedId && (
          <p className="text-sm text-green-700 dark:text-green-400 rounded-md border border-green-200 dark:border-green-900 bg-green-50 dark:bg-green-950/30 p-3">
            Vehículo creado: <code className="text-xs">{lastCreatedId}</code>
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

        {loading && !result ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            Cargando vehículos…
          </div>
        ) : result && result.data.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No hay vehículos. Creá uno con el botón de arriba.
          </p>
        ) : result ? (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Patente</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Marca / Modelo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.data.map((vehicle) => (
                  <TableRow key={vehicle.id}>
                    <TableCell>
                      <code className="text-xs">{vehicle.id}</code>
                    </TableCell>
                    <TableCell className="font-medium">
                      {vehicle.plate || vehicle.license_plate}
                    </TableCell>
                    <TableCell>{vehicle.type}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {[vehicle.brand, vehicle.model].filter(Boolean).join(" ") || "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{vehicle.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openDetail(vehicle.id)}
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
          title={
            detail
              ? `Vehículo ${detail.plate || detail.license_plate}`
              : "Detalle del vehículo"
          }
          loading={detailLoading}
          error={detailError}
          onClose={closeDetail}
          rows={
            detail
              ? [
                  { label: "ID", value: <code className="text-xs">{detail.id}</code> },
                  { label: "External ID", value: detail.external_id ?? "—" },
                  { label: "Patente", value: detail.plate || detail.license_plate },
                  { label: "Tipo", value: detail.type },
                  { label: "Marca", value: detail.brand ?? "—" },
                  { label: "Modelo", value: detail.model ?? "—" },
                  { label: "Año", value: detail.year ?? "—" },
                  { label: "Estado", value: detail.status },
                  { label: "CD", value: detail.distribution_center_id ?? "—" },
                  { label: "Creado", value: formatDateTime(detail.created_at) },
                  { label: "Actualizado", value: formatDateTime(detail.updated_at) },
                ]
              : []
          }
          raw={detail ?? undefined}
        />
      </CardContent>
    </Card>
  );
}
