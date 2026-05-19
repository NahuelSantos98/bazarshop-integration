"use client";

import { useState } from "react";
import { Truck, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useStore } from "@/lib/store";

export function DispatchPanel() {
  const orders = useStore((s) => s.orders);
  const pending = orders.filter((o) => o.status === "purchased");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Despacho</CardTitle>
        <CardDescription>
          Acá se programa el envío contra la flota. Hoy el bazar está aislado —
          en la próxima iteración conectamos con +simple para crear shipments,
          rutas y asignaciones.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex items-start gap-3 rounded-md border border-dashed bg-muted/30 p-4 text-sm">
          <AlertCircle className="size-4 mt-0.5 shrink-0 text-muted-foreground" />
          <div className="space-y-1">
            <p className="font-medium">Integración con +simple pendiente</p>
            <p className="text-muted-foreground">
              Apretar "Programar envío" todavía no hace nada — la idea es que
              acá disparemos POST a la API de +simple, creemos la ruta, asignemos
              flota y recibamos webhooks con el status. Por ahora sólo
              seleccionás las órdenes a despachar.
            </p>
          </div>
        </div>

        {pending.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No hay órdenes pendientes de despacho.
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
                />
                <div className="flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium leading-none">{o.itemTitle}</p>
                    <Badge variant="secondary">
                      ${o.price.toLocaleString("es-AR")}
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
          <Button disabled={selected.size === 0} title="Integración con +simple pendiente">
            <Truck />
            Programar envío ({selected.size})
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
