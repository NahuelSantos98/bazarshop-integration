# Bazar Zona Norte

Bazar de demo con flota propia que envía productos desde Palermo hacia toda Zona Norte de Buenos Aires (Pilar, Tigre, Nordelta, etc.).

Este proyecto es la contraparte "cliente" para mostrar la integración con [+simple](https://massimple.la). Por ahora vive **aislado** — todavía no toca ningún endpoint de +simple. En la próxima iteración se conecta vía API key + webhooks.

## Estructura

- **Catálogo** — alta de items (título, descripción, precio, stock).
- **Disponibles** — listado de items con stock. Permite comprar uno asignando comprador y dirección random de Zona Norte.
- **Órdenes** — historial de compras con su status.
- **Despacho** — selección de órdenes para programar envío. Stub hasta que esté la integración con +simple.

## Stack

- Next.js 15 (App Router) + React 19
- Tailwind CSS + shadcn/ui (mismo look que `+simple/dashboard/corp/integrations`)
- Estado: localStorage en cliente (sin backend propio)

## Desarrollo

```bash
npm install
npm run dev
# → http://localhost:4100
```

## Próximos pasos

- Tab **Setup**: pegar API key de +simple, mostrar URL de webhook.
- Tab **Flota**: alta de 3 drivers + 3 vehículos via `POST /api/fleet/*`.
- En **Despacho**: `POST /api/corp/shipments/native` → `POST /api/corp/routes/from-shipments` → `assign-vehicle`.
- Endpoint `/api/webhooks/massimple` para recibir eventos y mostrarlos en un panel "Live feed".
