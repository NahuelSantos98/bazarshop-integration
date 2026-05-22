"use client";

import { useState } from "react";
import { ShoppingCart, Loader2 } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { store, useStore } from "@/lib/store";
import { createShipmentForOrder } from "@/lib/bazar-api";
import type { Item } from "@/lib/types";

const SAMPLE_ADDRESSES = [
  "Av. del Libertador 12300, Nordelta",
  "Las Magnolias 450, Pilar",
  "Av. Cazón 1240, Tigre",
  "Italia 890, San Isidro",
  "Av. Maipú 2100, Olivos",
  "Av. Santa Fe 4500, Palermo",
  "Diagonal Salta 320, Martínez",
  "Belgrano 760, Beccar",
];

const SAMPLE_BUYERS = [
  "Juan Pérez",
  "María González",
  "Lucía Fernández",
  "Tomás López",
  "Camila Ruiz",
  "Federico Álvarez",
  "Sofía Martínez",
  "Nicolás Romero",
];

const SAMPLE_PHONES = [
  "5491155551111",
  "5491144442222",
  "5491133333333",
  "5491122224444",
  "5491111115555",
];

function randomAddress() {
  return SAMPLE_ADDRESSES[Math.floor(Math.random() * SAMPLE_ADDRESSES.length)];
}

function randomBuyer() {
  return SAMPLE_BUYERS[Math.floor(Math.random() * SAMPLE_BUYERS.length)];
}

function randomPhone() {
  return SAMPLE_PHONES[Math.floor(Math.random() * SAMPLE_PHONES.length)];
}

function BuyRow({ item }: { item: Item }) {
  const [buyer, setBuyer] = useState(randomBuyer());
  const [phone, setPhone] = useState(randomPhone());
  const [address, setAddress] = useState(randomAddress());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyer.trim() || !address.trim() || !phone.trim()) return;

    setLoading(true);
    setError(null);

    const order = store.buy({
      itemId: item.id,
      buyerName: buyer,
      contactPhone: phone,
      address,
    });

    if (!order) {
      setLoading(false);
      setError("Sin stock disponible");
      return;
    }

    try {
      const shipment = await createShipmentForOrder(order);
      store.updateOrder(order.id, {
        shipmentId: shipment.id,
        apiError: undefined,
      });
      setBuyer(randomBuyer());
      setPhone(randomPhone());
      setAddress(randomAddress());
    } catch (err) {
      const message = err instanceof Error ? err.message : "Error al crear shipment";
      store.updateOrder(order.id, { apiError: message });
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <p className="font-medium leading-none">{item.title}</p>
            <Badge variant="secondary">stock {item.stock}</Badge>
          </div>
          {item.description && (
            <p className="text-sm text-muted-foreground">{item.description}</p>
          )}
        </div>
        <p className="text-sm font-medium whitespace-nowrap">
          ${item.price.toLocaleString("es-AR")}
        </p>
      </div>
      <form
        onSubmit={submit}
        className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_2fr_auto]"
      >
        <div className="space-y-1.5">
          <Label
            htmlFor={`buyer-${item.id}`}
            className="text-xs text-muted-foreground"
          >
            Comprador
          </Label>
          <Input
            id={`buyer-${item.id}`}
            value={buyer}
            onChange={(e) => setBuyer(e.target.value)}
            placeholder="Juan Pérez"
            required
            disabled={loading}
          />
        </div>
        <div className="space-y-1.5">
          <Label
            htmlFor={`phone-${item.id}`}
            className="text-xs text-muted-foreground"
          >
            Teléfono
          </Label>
          <Input
            id={`phone-${item.id}`}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="5491155557777"
            required
            disabled={loading}
          />
        </div>
        <div className="space-y-1.5">
          <Label
            htmlFor={`address-${item.id}`}
            className="text-xs text-muted-foreground"
          >
            Dirección
          </Label>
          <Input
            id={`address-${item.id}`}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Calle 123, Pilar"
            required
            disabled={loading}
          />
        </div>
        <div className="flex items-end">
          <Button type="submit" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : <ShoppingCart />}
            {loading ? "Creando…" : "Comprar"}
          </Button>
        </div>
      </form>
      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  );
}

export function AvailablePanel() {
  const allItems = useStore((s) => s.items);
  const items = allItems.filter((i) => i.stock > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Items disponibles</CardTitle>
        <CardDescription>
          Cada compra crea una orden local y un shipment en +simple. La
          dirección se geocodifica en el backend con Google Maps.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No hay items con stock. Volvé al Catálogo a cargar productos.
          </p>
        ) : (
          <div className="divide-y rounded-md border">
            {items.map((item) => (
              <BuyRow key={item.id} item={item} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
