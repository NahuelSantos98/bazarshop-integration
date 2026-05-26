"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Truck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { store, useStore } from "@/lib/store";
import {
  bazarOrderIdFromShipmentExternalId,
  createRouteForShipments,
  fetchAvailableShipments,
} from "@/lib/bazar-api";
import type { Order, ShipmentPublic } from "@/lib/types";

function shipmentLabel(shipment: ShipmentPublic, order?: Order) {
  if (order) return order.itemTitle;
  return shipment.content || shipment.external_id || shipment.id;
}

function shipmentSubtitle(shipment: ShipmentPublic, order?: Order) {
  if (order) return `${order.buyerName} — ${order.address}`;
  const dest = shipment.destination;
  if (dest?.name || dest?.address) {
    return [dest.name, dest.address].filter(Boolean).join(" — ");
  }
  return shipment.external_id ?? "";
}

export function DispatchPanel() {
  const orders = useStore((s) => s.orders);
  const ordersById = useMemo(() => {
    const map = new Map<string, Order>();
    for (const o of orders) map.set(o.id, o);
    return map;
  }, [orders]);

  const [available, setAvailable] = useState<ShipmentPublic[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRouteId, setLastRouteId] = useState<string | null>(null);

  const loadAvailable = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const shipments = await fetchAvailableShipments();
      setAvailable(shipments);
      setSelected((prev) => {
        const ids = new Set(shipments.map((s) => s.id));
        return new Set([...prev].filter((id) => ids.has(id)));
      });
    } catch (err) {
      setAvailable([]);
      setListError(
        err instanceof Error ? err.message : "Error al cargar envíos disponibles"
      );
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadAvailable();
  }, [loadAvailable]);

  const rows = useMemo(
    () =>
      available.map((shipment) => {
        const orderId = bazarOrderIdFromShipmentExternalId(shipment.external_id);
        const order = orderId ? ordersById.get(orderId) : undefined;
        return { shipment, order };
      }),
    [available, ordersById]
  );

  const pendingWithoutShipment = orders.filter(
    (o) => o.status === "purchased" && !o.shipmentId
  );

  const toggle = (shipmentId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(shipmentId)) next.delete(shipmentId);
      else next.add(shipmentId);
      return next;
    });
  };

  const dispatch = async () => {
    const selectedShipments = available.filter((s) => selected.has(s.id));
    if (selectedShipments.length === 0) return;

    setLoading(true);
    setError(null);
    setLastRouteId(null);

    try {
      const route = await createRouteForShipments(selectedShipments);
      for (const shipment of selectedShipments) {
        const orderId = bazarOrderIdFromShipmentExternalId(shipment.external_id);
        if (orderId) {
          store.updateOrder(orderId, {
            routeId: route.id,
            status: "scheduled",
            shipmentId: shipment.id,
          });
        }
      }
      setSelected(new Set());
      setLastRouteId(route.id);
      await loadAvailable();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear la ruta");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Despacho</CardTitle>
          <CardDescription>
            Envíos sin ruta en +simple (
            <code className="text-xs">GET /shipments/available</code>). Seleccioná
            y creá una ruta con{" "}
            <code className="text-xs">POST /routes</code>.
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loadingList || loading}
          onClick={() => void loadAvailable()}
        >
          <RefreshCw
            className={`size-4 ${loadingList ? "animate-spin" : ""}`}
          />
          Actualizar
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        {pendingWithoutShipment.length > 0 && (
          <p className="text-sm text-amber-700 dark:text-amber-400 rounded-md border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-3">
            {pendingWithoutShipment.length} orden(es) local(es) sin shipment —
            creálos en Disponibles.
          </p>
        )}

        {listError && (
          <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 p-3">
            {listError}
          </p>
        )}

        {lastRouteId && (
          <p className="text-sm text-green-700 dark:text-green-400 rounded-md border border-green-200 dark:border-green-900 bg-green-50 dark:bg-green-950/30 p-3">
            Ruta creada: <code className="text-xs">{lastRouteId}</code>
          </p>
        )}

        {error && (
          <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 p-3">
            {error}
          </p>
        )}

        {loadingList && available.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            Cargando envíos sin ruta…
          </div>
        ) : available.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No hay envíos pendientes sin ruta asignada. Creá shipments en
            Disponibles o revisá que no estén ya en otra ruta.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {available.length} envío(s) listos para rutear.
            </p>
            <div className="divide-y rounded-md border">
              {rows.map(({ shipment, order }) => (
                <label
                  key={shipment.id}
                  className="flex items-start gap-3 p-4 hover:bg-muted/40 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={selected.has(shipment.id)}
                    onChange={() => toggle(shipment.id)}
                    disabled={loading || loadingList}
                  />
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium leading-none">
                        {shipmentLabel(shipment, order)}
                      </p>
                      {order && (
                        <Badge variant="secondary">
                          ${order.price.toLocaleString("es-AR")}
                        </Badge>
                      )}
                      <Badge variant="outline" className="font-mono text-xs">
                        {shipment.id}
                      </Badge>
                      {shipment.external_id && (
                        <Badge variant="outline" className="font-mono text-xs">
                          {shipment.external_id}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {shipmentSubtitle(shipment, order)}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </>
        )}

        <div className="flex justify-end gap-2">
          <Button
            disabled={selected.size === 0 || loading || loadingList}
            onClick={dispatch}
          >
            {loading ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Truck />
            )}
            {loading ? "Creando ruta…" : `Programar envío (${selected.size})`}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
