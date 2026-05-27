"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CatalogPanel } from "@/components/panels/catalog-panel";
import { AvailablePanel } from "@/components/panels/available-panel";
import { OrdersPanel } from "@/components/panels/orders-panel";
import { DispatchPanel } from "@/components/panels/dispatch-panel";
import { ApiLogPanel } from "@/components/panels/api-log-panel";
import { ShipmentsApiPanel } from "@/components/panels/shipments-api-panel";
import { RoutesApiPanel } from "@/components/panels/routes-api-panel";
import { AssignRoutesPanel } from "@/components/panels/assign-routes-panel";
import { DriversPanel } from "@/components/panels/drivers-panel";
import { VehiclesPanel } from "@/components/panels/vehicles-panel";
import { AssignmentsPanel } from "@/components/panels/assignments-panel";
import { WebhooksPanel } from "@/components/panels/webhooks-panel";
import { EventsPanel } from "@/components/panels/events-panel";
import { resetBazar } from "@/lib/bazar-reset";
import { ActiveTabProvider } from "@/lib/tab-context";

export default function Page() {
  const [activeTab, setActiveTab] = useState("catalog");

  return (
    <main className="mx-auto w-full max-w-5xl p-6 space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Bazar Zona Norte
          </h1>
          <p className="text-sm text-muted-foreground">
            Bazar de demo con flota propia. Envíos desde Palermo hacia Pilar,
            Tigre, Nordelta y toda Zona Norte. Conectado a +simple: compras crean
            shipments y despacho arma rutas.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => resetBazar()}
          className="shrink-0"
        >
          <Trash2 />
          Limpiar todo
        </Button>
      </header>

      <ActiveTabProvider value={activeTab}>
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full"
        >
        <div className="overflow-x-auto pb-1">
          <TabsList className="w-max min-w-full">
          <TabsTrigger value="catalog">Catálogo</TabsTrigger>
          <TabsTrigger value="available">Disponibles</TabsTrigger>
          <TabsTrigger value="orders">Órdenes</TabsTrigger>
          <TabsTrigger value="dispatch">Despacho</TabsTrigger>
          <TabsTrigger value="shipments-api">Ver órdenes</TabsTrigger>
          <TabsTrigger value="routes-api">Ver rutas</TabsTrigger>
          <TabsTrigger value="assign-routes">Asignar rutas</TabsTrigger>
          <TabsTrigger value="drivers">Conductores</TabsTrigger>
          <TabsTrigger value="vehicles">Vehículos</TabsTrigger>
          <TabsTrigger value="assignments">Asignaciones</TabsTrigger>
          <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
          <TabsTrigger value="events">Eventos</TabsTrigger>
          <TabsTrigger value="api-log">Log API</TabsTrigger>
          </TabsList>
        </div>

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
        <TabsContent value="shipments-api" className="mt-4">
          <ShipmentsApiPanel />
        </TabsContent>
        <TabsContent value="routes-api" className="mt-4">
          <RoutesApiPanel />
        </TabsContent>
        <TabsContent value="assign-routes" className="mt-4">
          <AssignRoutesPanel />
        </TabsContent>
        <TabsContent value="drivers" className="mt-4">
          <DriversPanel />
        </TabsContent>
        <TabsContent value="vehicles" className="mt-4">
          <VehiclesPanel />
        </TabsContent>
        <TabsContent value="assignments" className="mt-4">
          <AssignmentsPanel />
        </TabsContent>
        <TabsContent value="webhooks" className="mt-4">
          <WebhooksPanel />
        </TabsContent>
        <TabsContent value="events" className="mt-4">
          <EventsPanel />
        </TabsContent>
        <TabsContent value="api-log" className="mt-4">
          <ApiLogPanel />
        </TabsContent>
        </Tabs>
      </ActiveTabProvider>
    </main>
  );
}
