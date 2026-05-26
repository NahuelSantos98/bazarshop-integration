"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, Loader2, Package, Pencil, Trash2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  formatDateOnly,
  formatDateTime,
  ResourceDetailDialog,
} from "@/components/public-api/resource-detail-dialog";
import { deleteShipment, fetchShipmentsList, updateShipment } from "@/lib/bazar-api";
import { todayIsoDate } from "@/lib/dates";
import { massimpleApi } from "@/lib/massimple-api";
import { useCloseDetailOnTabChange } from "@/lib/tab-context";
import type {
  PaginatedList,
  PublicListView,
  ShipmentPublic,
  WhoamiResponse,
} from "@/lib/types";

function formatScheduledDate(iso: string | null | undefined) {
  return formatDateOnly(iso);
}

function statusVariant(status: string) {
  if (status === "delivered") return "default" as const;
  if (status === "cancelled" || status === "failed") return "destructive" as const;
  if (status === "pending") return "secondary" as const;
  return "outline" as const;
}

const NON_EDITABLE_SHIPMENT_STATUSES = new Set(["delivered", "cancelled", "failed"]);

function canEditShipment(shipment: ShipmentPublic) {
  return !NON_EDITABLE_SHIPMENT_STATUSES.has(shipment.status);
}

export function ShipmentsApiPanel() {
  const [view, setView] = useState<PublicListView>("today");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PaginatedList<ShipmentPublic> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detail, setDetail] = useState<ShipmentPublic | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<ShipmentPublic | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editAmount, setEditAmount] = useState("0");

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

  useCloseDetailOnTabChange("shipments-api", detailOpen || editOpen, () => {
    closeDetail();
    closeEdit();
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchShipmentsList(view, page);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Error al cargar envíos");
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

  const openDetail = async (shipmentId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetail(null);

    try {
      const { data } = await massimpleApi.getShipment(shipmentId);
      setDetail(data as ShipmentPublic);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : "Error al cargar el envío"
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const openEdit = async (shipmentId: string) => {
    setEditOpen(true);
    setEditLoading(true);
    setEditError(null);
    setEditTarget(null);
    try {
      const { data } = await massimpleApi.getShipment(shipmentId);
      const shipment = data as ShipmentPublic;
      if (!canEditShipment(shipment)) {
        throw new Error("Este envío no se puede editar en su estado actual");
      }
      setEditTarget(shipment);
      setEditContent(shipment.content ?? "");
      setEditAmount(String(shipment.amount_to_collect ?? 0));
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Error al cargar el envío"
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
      await updateShipment(editTarget.id, {
        content: editContent.trim(),
        amount_to_collect: Number(editAmount),
      });
      closeEdit();
      if (detail?.id === editTarget.id) await openDetail(editTarget.id);
      await load();
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Error al actualizar envío"
      );
    } finally {
      setEditSaving(false);
    }
  };

  const removeShipment = async (shipmentId: string) => {
    setDeletingId(shipmentId);
    setActionError(null);
    try {
      await deleteShipment(shipmentId);
      if (detail?.id === shipmentId) closeDetail();
      await load();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Error al eliminar envío"
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="size-5" />
          Ver órdenes (+simple)
        </CardTitle>
        <CardDescription>
          Envíos de la empresa asociada a tu API key
          {companyId ? (
            <>
              {" "}
              (<code className="text-xs">{companyId}</code>)
            </>
          ) : null}
          . Por defecto se muestran los programados para hoy (
          {todayIsoDate()}). Editá con{" "}
          <code className="text-xs">PATCH /shipments/{"{id}"}</code> (contenido y monto a cobrar).
          Eliminá envíos con{" "}
          <code className="text-xs">DELETE /shipments/{"{id}"}</code>.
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
            Cargando envíos…
          </div>
        ) : result && result.data.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No hay envíos para esta vista.
          </p>
        ) : result ? (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>External ID</TableHead>
                  <TableHead>Tracking</TableHead>
                  <TableHead>Destino</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Programado</TableHead>
                  <TableHead>Ruta</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {result.data.map((shipment) => (
                  <TableRow key={shipment.id}>
                    <TableCell>
                      <code className="text-xs">{shipment.id}</code>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {shipment.external_id ?? "—"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {shipment.tracking_number ?? "—"}
                    </TableCell>
                    <TableCell className="max-w-[200px]">
                      <p className="truncate font-medium">
                        {shipment.destination?.name ?? "—"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {shipment.destination?.address ?? "—"}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(shipment.status)}>
                        {shipment.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatScheduledDate(shipment.scheduled_date)}
                    </TableCell>
                    <TableCell>
                      {shipment.assigned_route_id ? (
                        <code className="text-xs">
                          {shipment.assigned_route_id}
                        </code>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex flex-wrap justify-end gap-2">
                        {canEditShipment(shipment) && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(shipment.id)}
                          >
                            <Pencil className="size-4" />
                            Editar
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openDetail(shipment.id)}
                        >
                          <Eye className="size-4" />
                          Ver detalle
                        </Button>
                        <ConfirmActionButton
                          label="Eliminar"
                          confirmMessage={`¿Eliminar el envío ${shipment.external_id || shipment.id}?`}
                          loading={deletingId === shipment.id}
                          disabled={Boolean(deletingId && deletingId !== shipment.id)}
                          variant="destructive"
                          icon={<Trash2 className="size-4" />}
                          onConfirm={() => removeShipment(shipment.id)}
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
          title={detail ? `Envío ${detail.id}` : "Detalle del envío"}
          loading={detailLoading}
          error={detailError}
          onClose={closeDetail}
          rows={
            detail
              ? [
                  { label: "ID", value: <code className="text-xs">{detail.id}</code> },
                  { label: "External ID", value: detail.external_id ?? "—" },
                  { label: "Tracking", value: detail.tracking_number ?? "—" },
                  { label: "Estado", value: detail.status },
                  { label: "Contenido", value: detail.content ?? "—" },
                  {
                    label: "A cobrar",
                    value:
                      detail.amount_to_collect != null
                        ? `$${detail.amount_to_collect.toLocaleString("es-AR")}`
                        : "—",
                  },
                  { label: "Destinatario", value: detail.destination?.name ?? "—" },
                  { label: "Dirección", value: detail.destination?.address ?? "—" },
                  {
                    label: "Teléfono",
                    value: detail.destination?.contact_phone ?? "—",
                  },
                  { label: "Programado", value: formatScheduledDate(detail.scheduled_date) },
                  { label: "Ruta asignada", value: detail.assigned_route_id ?? "—" },
                  { label: "Creado", value: formatDateTime(detail.created_at) },
                  { label: "Actualizado", value: formatDateTime(detail.updated_at) },
                ]
              : []
          }
          raw={detail ?? undefined}
        />

        <ResourceFormDialog
          open={editOpen}
          title={editTarget ? `Editar envío ${editTarget.id}` : "Editar envío"}
          description="Solo podés modificar contenido y monto a cobrar."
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
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-shipment-content">Contenido</Label>
                <Input
                  id="edit-shipment-content"
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-shipment-amount">Monto a cobrar</Label>
                <Input
                  id="edit-shipment-amount"
                  type="number"
                  min={0}
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  required
                />
              </div>
            </div>
          )}
        </ResourceFormDialog>
      </CardContent>
    </Card>
  );
}
