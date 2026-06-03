"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, KeyRound, Loader2, Pencil, Plus, Trash2, User, X } from "lucide-react";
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
import { ConfirmActionButton } from "@/components/public-api/confirm-action-button";
import { ResourceFormDialog } from "@/components/public-api/resource-form-dialog";
import {
  changeDriverPassword,
  deleteDriver,
  fetchDriversList,
  updateDriver,
} from "@/lib/bazar-api";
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
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<DriverPublic | null>(null);
  const [editPhone, setEditPhone] = useState("");
  const [editLicenseNumber, setEditLicenseNumber] = useState("");
  const [editPreferredAreas, setEditPreferredAreas] = useState("");
  const [editExperience, setEditExperience] = useState("0");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordTarget, setPasswordTarget] = useState<DriverPublic | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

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

  const closeEdit = useCallback(() => {
    setEditOpen(false);
    setEditTarget(null);
    setEditError(null);
  }, []);

  const closePassword = useCallback(() => {
    setPasswordOpen(false);
    setPasswordTarget(null);
    setPasswordError(null);
    setNewPassword("");
    setConfirmPassword("");
  }, []);

  useCloseDetailOnTabChange("drivers", detailOpen || editOpen || passwordOpen, () => {
    closeDetail();
    closeEdit();
    closePassword();
  });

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

  const openEdit = async (driverId: string) => {
    setEditOpen(true);
    setEditLoading(true);
    setEditError(null);
    setEditTarget(null);
    try {
      const { data } = await massimpleApi.getDriver(driverId);
      const driver = data as DriverPublic;
      setEditTarget(driver);
      setEditPhone(driver.phone);
      setEditLicenseNumber(driver.license_number ?? "");
      setEditPreferredAreas((driver.preferred_areas ?? []).join(", "));
      setEditExperience(String(driver.experience ?? 0));
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Error al cargar conductor"
      );
    } finally {
      setEditLoading(false);
    }
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;

    setEditSaving(true);
    setEditError(null);
    try {
      const preferredAreas = editPreferredAreas
        .split(",")
        .map((entry) => entry.trim())
        .filter(Boolean);

      await updateDriver(editTarget.id, {
        phone: editPhone.trim(),
        license_number: editLicenseNumber.trim().toUpperCase(),
        preferred_areas: preferredAreas,
        experience: Number(editExperience),
      });
      closeEdit();
      if (detail?.id === editTarget.id) await openDetail(editTarget.id);
      await load();
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Error al actualizar conductor"
      );
    } finally {
      setEditSaving(false);
    }
  };

  const openPassword = (driver: DriverPublic) => {
    setPasswordTarget(driver);
    setPasswordError(null);
    setNewPassword("");
    setConfirmPassword("");
    setPasswordOpen(true);
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordTarget) return;

    const trimmed = newPassword.trim();
    if (trimmed.length < 6) {
      setPasswordError("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    if (trimmed !== confirmPassword.trim()) {
      setPasswordError("Las contraseñas no coinciden");
      return;
    }

    setPasswordSaving(true);
    setPasswordError(null);
    try {
      await changeDriverPassword(passwordTarget.id, trimmed);
      closePassword();
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : "Error al cambiar contraseña"
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  const removeDriver = async (driverId: string) => {
    setDeletingId(driverId);
    setActionError(null);
    try {
      await deleteDriver(driverId);
      if (detail?.id === driverId) closeDetail();
      await load();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Error al eliminar conductor"
      );
    } finally {
      setDeletingId(null);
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
            Creá, listá, editá y eliminá conductores con{" "}
            <code className="text-xs">POST /drivers</code>,{" "}
            <code className="text-xs">PATCH /drivers/{"{id}"}</code>,{" "}
            <code className="text-xs">GET /drivers</code> y{" "}
            <code className="text-xs">DELETE /drivers/{"{id}"}</code> y{" "}
            <code className="text-xs">POST /drivers/{"{id}"}/change-password</code>.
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

        {actionError && (
          <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 p-3">
            {actionError}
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
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openPassword(driver)}
                        >
                          <KeyRound className="size-4" />
                          Contraseña
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(driver.id)}
                        >
                          <Pencil className="size-4" />
                          Editar
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openDetail(driver.id)}
                        >
                          <Eye className="size-4" />
                          Ver detalle
                        </Button>
                        <ConfirmActionButton
                          label="Eliminar"
                          confirmMessage={`¿Eliminar al conductor ${driver.name}?`}
                          loading={deletingId === driver.id}
                          disabled={Boolean(deletingId && deletingId !== driver.id)}
                          variant="destructive"
                          icon={<Trash2 className="size-4" />}
                          onConfirm={() => removeDriver(driver.id)}
                        />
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
                  {
                    label: "Zonas preferidas",
                    value: detail.preferred_areas?.length
                      ? detail.preferred_areas.join(", ")
                      : "—",
                  },
                  { label: "Experiencia (años)", value: detail.experience ?? "—" },
                  { label: "Estado", value: detail.status },
                  { label: "CD", value: detail.distribution_center_id ?? "—" },
                  { label: "Creado", value: formatDateTime(detail.created_at) },
                  { label: "Actualizado", value: formatDateTime(detail.updated_at) },
                ]
              : []
          }
          raw={detail ?? undefined}
        />

        <ResourceFormDialog
          open={passwordOpen}
          title={
            passwordTarget
              ? `Contraseña — ${passwordTarget.name}`
              : "Cambiar contraseña"
          }
          description={`POST /drivers/${passwordTarget?.id ?? "{id}"}/change-password. El conductor podrá ingresar a DriverApp con documento ${passwordTarget?.document ?? ""} y esta clave.`}
          saving={passwordSaving}
          error={passwordError}
          onClose={closePassword}
          onSubmit={savePassword}
          submitLabel="Actualizar contraseña"
        >
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label htmlFor="driver-new-password">Nueva contraseña</Label>
              <Input
                id="driver-new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                minLength={6}
                autoComplete="new-password"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="driver-confirm-password">Confirmar contraseña</Label>
              <Input
                id="driver-confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={6}
                autoComplete="new-password"
                required
              />
            </div>
          </div>
        </ResourceFormDialog>

        <ResourceFormDialog
          open={editOpen}
          title={editTarget ? `Editar ${editTarget.name}` : "Editar conductor"}
          description="Solo podés modificar teléfono, licencia, zonas preferidas y años de experiencia."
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-driver-phone">Teléfono</Label>
                <Input
                  id="edit-driver-phone"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-driver-license">Número de licencia</Label>
                <Input
                  id="edit-driver-license"
                  value={editLicenseNumber}
                  onChange={(e) => setEditLicenseNumber(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="edit-driver-areas">Zonas preferidas</Label>
                <Input
                  id="edit-driver-areas"
                  value={editPreferredAreas}
                  onChange={(e) => setEditPreferredAreas(e.target.value)}
                  placeholder="Palermo, Belgrano, Núñez"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-driver-experience">Años de experiencia</Label>
                <Input
                  id="edit-driver-experience"
                  type="number"
                  min={0}
                  value={editExperience}
                  onChange={(e) => setEditExperience(e.target.value)}
                />
              </div>
            </div>
          )}
        </ResourceFormDialog>
      </CardContent>
    </Card>
  );
}
