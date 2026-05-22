"use client";

import { useState } from "react";
import { Truck, Loader2 } from "lucide-react";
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
import { createRouteForOrders } from "@/lib/bazar-api";

export function DispatchPanel() {
  const orders = useStore((s) => s.orders);
  const pending = orders.filter(
    (o) => o.status === "purchased" && o.shipmentId && !o.apiError
  );
  const pendingWithoutShipment = orders.filter(
    (o) => o.status === "purchased" && !o.shipmentId
  );
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRouteId, setLastRouteId] = useState<string | null>(null);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const dispatch = async () => {
    const selectedOrders = pending.filter((o) => selected.has(o.id));
    if (selectedOrders.length === 0) return;

    setLoading(true);
    setError(null);
    setLastRouteId(null);

    try {
      const route = await createRouteForOrders(selectedOrders);
      store.scheduleOrders(
        selectedOrders.map((o) => o.id),
        route.id
      );
      setSelected(new Set());
      setLastRouteId(route.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear la ruta");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Despacho</CardTitle>
        <CardDescription>
          Seleccioná órdenes con shipment y creá una ruta en +simple con{" "}
          <code className="text-xs">POST /routes/from-shipments</code> (optimiza
          automáticamente).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {pendingWithoutShipment.length > 0 && (
          <p className="text-sm text-amber-700 dark:text-amber-400 rounded-md border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-3">
            {pendingWithoutShipment.length} orden(es) sin shipment — revisá la
            pestaña Órdenes o el Log API.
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

        {pending.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No hay órdenes listas para despacho. Comprá items con shipment
            creado.
          </p>
        ) : (
          <div className="divide-y rounded-md border">
            {pending.map((o) => (
              <label
                key={o.id}
                className="flex items-start gap-3 p-4 hover:bg-muted/40 cursor-pointer"
              >
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={selected.has(o.id)}
                  onChange={() => toggle(o.id)}
                  disabled={loading}
                />
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium leading-none">{o.itemTitle}</p>
                    <Badge variant="secondary">
                      ${o.price.toLocaleString("es-AR")}
                    </Badge>
                    <Badge variant="outline" className="font-mono text-xs">
                      {o.shipmentId}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {o.buyerName} — {o.address}
                  </p>
                </div>
              </label>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <Button
            disabled={selected.size === 0 || loading}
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
