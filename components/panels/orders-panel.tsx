"use client";

import { Trash2 } from "lucide-react";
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
import { resetBazar } from "@/lib/bazar-reset";
import { useStore } from "@/lib/store";
import type { OrderStatus } from "@/lib/types";

const STATUS_LABEL: Record<OrderStatus, string> = {
  purchased: "Comprado",
  scheduled: "Programado",
  in_transit: "En viaje",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

const STATUS_VARIANT: Record<
  OrderStatus,
  "default" | "secondary" | "outline" | "destructive"
> = {
  purchased: "secondary",
  scheduled: "outline",
  in_transit: "default",
  delivered: "default",
  cancelled: "destructive",
};

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString("es-AR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function OrdersPanel() {
  const orders = useStore((s) => s.orders);
  const items = useStore((s) => s.items);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Órdenes</CardTitle>
          <CardDescription>
            Cada compra dispara un shipment en +simple. Desde Despacho agrupás
            shipments en rutas.
          </CardDescription>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => resetBazar()}
          disabled={orders.length === 0 && items.length === 0}
        >
          <Trash2 />
          Limpiar
        </Button>
      </CardHeader>
      <CardContent>
        {orders.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            Todavía no hay órdenes. Comprá algún item desde Disponibles.
          </p>
        ) : (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Comprador</TableHead>
                  <TableHead>Dirección</TableHead>
                  <TableHead>Shipment</TableHead>
                  <TableHead>Ruta</TableHead>
                  <TableHead className="text-right">Precio</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Fecha</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="font-medium">{o.itemTitle}</TableCell>
                    <TableCell>{o.buyerName}</TableCell>
                    <TableCell className="text-muted-foreground max-w-[180px] truncate">
                      {o.address}
                    </TableCell>
                    <TableCell>
                      {o.shipmentId ? (
                        <code className="text-xs">{o.shipmentId}</code>
                      ) : o.apiError ? (
                        <span className="text-xs text-destructive" title={o.apiError}>
                          Error
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">…</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {o.routeId ? (
                        <code className="text-xs">{o.routeId}</code>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      ${o.price.toLocaleString("es-AR")}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[o.status]}>
                        {STATUS_LABEL[o.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap">
                      {formatDate(o.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
