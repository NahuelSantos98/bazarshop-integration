"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CatalogPanel } from "@/components/panels/catalog-panel";
import { AvailablePanel } from "@/components/panels/available-panel";
import { OrdersPanel } from "@/components/panels/orders-panel";
import { DispatchPanel } from "@/components/panels/dispatch-panel";

export default function Page() {
  return (
    <main className="mx-auto w-full max-w-5xl p-6 space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Bazar Zona Norte
        </h1>
        <p className="text-sm text-muted-foreground">
          Bazar de demo con flota propia. Envíos desde Palermo hacia Pilar,
          Tigre, Nordelta y toda Zona Norte. Sistema aislado — todavía sin
          integración con +simple.
        </p>
      </header>

      <Tabs defaultValue="catalog" className="w-full">
        <TabsList>
          <TabsTrigger value="catalog">Catálogo</TabsTrigger>
          <TabsTrigger value="available">Disponibles</TabsTrigger>
          <TabsTrigger value="orders">Órdenes</TabsTrigger>
          <TabsTrigger value="dispatch">Despacho</TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="mt-4">
          <CatalogPanel />
        </TabsContent>
        <TabsContent value="available" className="mt-4">
          <AvailablePanel />
        </TabsContent>
        <TabsContent value="orders" className="mt-4">
          <OrdersPanel />
        </TabsContent>
        <TabsContent value="dispatch" className="mt-4">
          <DispatchPanel />
        </TabsContent>
      </Tabs>
    </main>
  );
}
