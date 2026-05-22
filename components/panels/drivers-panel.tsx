"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Loader2, Plus, User, X } from "lucide-react";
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
import { fetchDriversList } from "@/lib/bazar-api";
import { massimpleApi } from "@/lib/massimple-api";
import { useCloseDetailOnTabChange } from "@/lib/tab-context";
import type {
  DriverCreateResponse,
  DriverPublic,
  PaginatedList,
} from "@/lib/types";

const LICENSE_TYPES = ["A", "B", "C", "D"] as const;

export function DriversPanel() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PaginatedList<DriverPublic> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [lastTempPassword, setLastTempPassword] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detail, setDetail] = useState<DriverPublic | null>(null);

  const [name, setName] = useState("Juan Conductor");
  const [document, setDocument] = useState("");
  const [phone, setPhone] = useState("5491155550000");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [licenseType, setLicenseType] = useState<(typeof LICENSE_TYPES)[number]>("B");
  const [password, setPassword] = useState("");

  const closeDetail = useCallback(() => {
    setDetailOpen(false);
    setDetail(null);
    setDetailError(null);
  }, []);

  useCloseDetailOnTabChange("drivers", detailOpen, closeDetail);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await fetchDriversList(page));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Error al cargar conductores");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setName("Juan Conductor");
    setDocument("");
    setPhone("5491155550000");
    setLicenseNumber("");
    setLicenseType("B");
    setPassword("");
    setCreateError(null);
  };

  const createDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!document.trim() || !phone.trim() || !licenseNumber.trim()) return;

    setCreating(true);
    setCreateError(null);
    setLastTempPassword(null);

    const trimmedPassword = password.trim();
    if (trimmedPassword && trimmedPassword.length < 6) {
      setCreateError("La contraseña debe tener al menos 6 caracteres");
      setCreating(false);
      return;
    }

    const externalId = `bazar-drv-${Date.now()}`;
    const body: Record<string, string> = {
      external_id: externalId,
      name: name.trim(),
      document: document.trim(),
      phone: phone.trim(),
      license_number: licenseNumber.trim().toUpperCase(),
      license_type: licenseType,
    };
    if (trimmedPassword) body.password = trimmedPassword;

    try {
      const { data } = await massimpleApi.createDriver(
        body,
        newIdempotencyKey("driver")
      );
      const response = data as DriverCreateResponse;
      if (response.temporary_password) {
        setLastTempPassword(response.temporary_password);
      }
      resetForm();
      setFormOpen(false);
      setPage(1);
      await load();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Error al crear conductor"
      );
    } finally {
      setCreating(false);
    }
  };

  const openDetail = async (driverId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetail(null);
    try {
      const { data } = await massimpleApi.getDriver(driverId);
      setDetail(data as DriverPublic);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : "Error al cargar conductor"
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
            <User className="size-5" />
            Conductores (+simple)
          </CardTitle>
          <CardDescription>
            Creá y listá conductores con{" "}
            <code className="text-xs">POST /drivers</code> y{" "}
            <code className="text-xs">GET /drivers</code>.
          </CardDescription>
        </div>
        <Collapsible open={formOpen} onOpenChange={setFormOpen}>
          <CollapsibleTrigger asChild>
            <Button size="sm" variant={formOpen ? "ghost" : "default"}>
              {formOpen ? <X /> : <Plus />}
              {formOpen ? "Cancelar" : "Nuevo conductor"}
            </Button>
          </CollapsibleTrigger>
        </Collapsible>
      </CardHeader>

      <Collapsible open={formOpen} onOpenChange={setFormOpen}>
        <CollapsibleContent>
          <CardContent className="border-t bg-muted/30 pt-6">
            <form onSubmit={createDriver} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="driver-name">Nombre</Label>
                <Input
                  id="driver-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="driver-document">Documento</Label>
                <Input
                  id="driver-document"
                  value={document}
                  onChange={(e) => setDocument(e.target.value)}
                  placeholder="30123456"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="driver-phone">Teléfono</Label>
                <Input
                  id="driver-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="driver-license">Licencia</Label>
                <Input
                  id="driver-license"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder="B12345678"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="driver-license-type">Tipo licencia</Label>
                <select
                  id="driver-license-type"
                  value={licenseType}
                  onChange={(e) =>
                    setLicenseType(e.target.value as (typeof LICENSE_TYPES)[number])
                  }
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {LICENSE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="driver-password">
                  Contraseña{" "}
                  <span className="font-normal text-muted-foreground">
                    (opcional, mín. 6 caracteres)
                  </span>
                </Label>
                <Input
                  id="driver-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Si la dejás vacía, +simple genera una temporal"
                  minLength={6}
                  autoComplete="new-password"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end">
                <Button type="submit" disabled={creating}>
                  {creating ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Plus />
                  )}
                  {creating ? "Creando…" : "Crear conductor"}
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
        {lastTempPassword && (
          <p className="text-sm text-amber-800 dark:text-amber-300 rounded-md border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-3">
            Contraseña temporal (solo se muestra una vez):{" "}
            <code className="text-xs">{lastTempPassword}</code>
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
            Cargando conductores…
          </div>
        ) : result && result.data.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No hay conductores. Creá uno con el botón de arriba.
          </p>
        ) : result ? (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Documento</TableHead>
                  <TableHead>Teléfono</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.data.map((driver) => (
                  <TableRow key={driver.id}>
                    <TableCell>
                      <code className="text-xs">{driver.id}</code>
                    </TableCell>
                    <TableCell className="font-medium">{driver.name}</TableCell>
                    <TableCell>{driver.document}</TableCell>
                    <TableCell>{driver.phone}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{driver.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openDetail(driver.id)}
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
          title={detail ? `Conductor ${detail.name}` : "Detalle del conductor"}
          loading={detailLoading}
          error={detailError}
          onClose={closeDetail}
          rows={
            detail
              ? [
                  { label: "ID", value: <code className="text-xs">{detail.id}</code> },
                  { label: "External ID", value: detail.external_id ?? "—" },
                  { label: "Nombre", value: detail.name },
                  { label: "Documento", value: detail.document },
                  { label: "Teléfono", value: detail.phone },
                  { label: "Licencia", value: detail.license_number ?? "—" },
                  { label: "Tipo", value: detail.license_type ?? "—" },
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
