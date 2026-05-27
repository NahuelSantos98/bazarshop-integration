"use client";

import { useCallback, useEffect, useState } from "react";
import { Copy, Eye, Inbox, Loader2, Plus, RefreshCw, Trash2, Webhook, X } from "lucide-react";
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
  createWebhook,
  fetchWebhook,
  fetchWebhooksList,
} from "@/lib/bazar-api";
import { useCloseDetailOnTabChange } from "@/lib/tab-context";
import type { WebhookPublic } from "@/lib/types";

type WebhookInboxEntry = {
  id: string;
  receivedAt: string;
  eventId?: string;
  eventType?: string;
  signatureVerified: boolean;
  payload: unknown;
};

type WebhookInboxResponse = {
  configured: boolean;
  receiverPath: string;
  publicUrl: string | null;
  events: WebhookInboxEntry[];
};

const SUGGESTED_EVENTS = [
  "route.stop.status_changed",
  "shipment.status_changed",
  "route.optimized",
  "shipment.created",
  "route.status_changed",
  "assignment.created",
] as const;

/** Eventos típicos para seguimiento cuando el chofer avanza paradas en la DriverApp. */
const DRIVER_TRACKING_EVENTS =
  "route.stop.status_changed,shipment.status_changed,route.optimized";

function statusVariant(status: string) {
  if (status === "active") return "default" as const;
  if (status === "paused") return "secondary" as const;
  return "outline" as const;
}

function parseEventsInput(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "*") return ["*"];
  return trimmed
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function webhookSiteInboxUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== "webhook.site") return null;
    return `https://webhook.site/#!/${parsed.pathname.replace(/^\//, "")}`;
  } catch {
    return null;
  }
}

export function WebhooksPanel() {
  const [webhooks, setWebhooks] = useState<WebhookPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [lastSecret, setLastSecret] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detail, setDetail] = useState<WebhookPublic | null>(null);

  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("Bazarshop demo");
  const [eventsInput, setEventsInput] = useState(DRIVER_TRACKING_EVENTS);

  const [inbox, setInbox] = useState<WebhookInboxResponse | null>(null);
  const [inboxLoading, setInboxLoading] = useState(true);
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const closeDetail = useCallback(() => {
    setDetailOpen(false);
    setDetail(null);
    setDetailError(null);
  }, []);

  useCloseDetailOnTabChange("webhooks", detailOpen, closeDetail);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setWebhooks(await fetchWebhooksList());
    } catch (err) {
      setWebhooks([]);
      setError(err instanceof Error ? err.message : "Error al cargar webhooks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loadInbox = useCallback(async () => {
    try {
      const res = await fetch("/api/webhooks/inbox", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setInbox(await res.json());
    } catch {
      setInbox(null);
    } finally {
      setInboxLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInbox();
    const timer = window.setInterval(loadInbox, 5000);
    return () => window.clearInterval(timer);
  }, [loadInbox]);

  const receiverUrl =
    inbox?.publicUrl ??
    (typeof window !== "undefined"
      ? `${window.location.origin}${inbox?.receiverPath ?? "/api/webhooks/massimple"}`
      : null);

  const copyReceiverUrl = async () => {
    if (!receiverUrl) return;
    await navigator.clipboard.writeText(receiverUrl);
    setCopiedUrl(true);
    window.setTimeout(() => setCopiedUrl(false), 2000);
  };

  const clearInbox = async () => {
    await fetch("/api/webhooks/inbox", { method: "DELETE" });
    await loadInbox();
  };

  const resetForm = () => {
    setUrl("");
    setDescription("Bazarshop demo");
    setEventsInput(DRIVER_TRACKING_EVENTS);
    setCreateError(null);
  };

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setCreating(true);
    setCreateError(null);
    setLastSecret(null);

    const body: Record<string, unknown> = {
      url: url.trim(),
      events: parseEventsInput(eventsInput),
    };
    const desc = description.trim();
    if (desc) body.description = desc;

    try {
      const { webhook } = await createWebhook(body);
      if (webhook.secret) {
        setLastSecret(webhook.secret);
      }
      resetForm();
      setFormOpen(false);
      await load();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : "Error al crear webhook"
      );
    } finally {
      setCreating(false);
    }
  };

  const openDetail = async (webhookId: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailError(null);
    setDetail(null);
    try {
      setDetail(await fetchWebhook(webhookId));
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : "Error al cargar webhook"
      );
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Webhook className="size-5" />
            Webhooks (+simple)
          </CardTitle>
          <CardDescription>
            Listá y registrá endpoints con{" "}
            <code className="text-xs">GET /webhooks</code>,{" "}
            <code className="text-xs">GET /webhooks/{"{id}"}</code> y{" "}
            <code className="text-xs">POST /webhooks</code>. Requiere scope{" "}
            <code className="text-xs">webhooks:manage</code>. Para auditoría sin
            depender del POST, usá el tab <strong>Eventos</strong> (
            <code className="text-xs">GET /events</code>,{" "}
            <code className="text-xs">events:read</code>).
          </CardDescription>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={load}
            disabled={loading}
          >
            {loading ? (
              <Loader2 className="animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
            Actualizar
          </Button>
          <Collapsible open={formOpen} onOpenChange={setFormOpen}>
            <CollapsibleTrigger asChild>
              <Button size="sm" variant={formOpen ? "ghost" : "default"}>
                {formOpen ? <X /> : <Plus />}
                {formOpen ? "Cancelar" : "Nuevo webhook"}
              </Button>
            </CollapsibleTrigger>
          </Collapsible>
        </div>
      </CardHeader>

      <Collapsible open={formOpen} onOpenChange={setFormOpen}>
        <CollapsibleContent>
          <CardContent className="border-t bg-muted/30 pt-6">
            <form onSubmit={submitCreate} className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="webhook-url">URL HTTPS</Label>
                <Input
                  id="webhook-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://webhook.site/tu-uuid-aqui"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Pegá la URL de{" "}
                  <a
                    href="https://webhook.site"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    webhook.site
                  </a>
                  . Debe ser HTTPS y pública.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="webhook-description">Descripción</Label>
                <Input
                  id="webhook-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Webhook de demo bazarshop"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="webhook-events">Eventos</Label>
                <Input
                  id="webhook-events"
                  value={eventsInput}
                  onChange={(e) => setEventsInput(e.target.value)}
                  placeholder="* o route.stop.status_changed, shipment.status_changed"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setEventsInput(DRIVER_TRACKING_EVENTS)}
                  >
                    Preset: seguimiento chofer
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setEventsInput("*")}
                  >
                    Todos (*)
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Usá <code className="text-xs">*</code> para todos, o una lista
                  separada por comas. Para seguimiento desde la DriverApp incluí{" "}
                  <code className="text-xs">route.stop.status_changed</code> y{" "}
                  <code className="text-xs">shipment.status_changed</code>.
                  Sugeridos:{" "}
                  {SUGGESTED_EVENTS.map((ev) => (
                    <button
                      key={ev}
                      type="button"
                      className="mr-1 underline"
                      onClick={() =>
                        setEventsInput((current) =>
                          current.trim() === "*" || !current.trim()
                            ? ev
                            : `${current}, ${ev}`
                        )
                      }
                    >
                      {ev}
                    </button>
                  ))}
                </p>
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={creating}>
                  {creating ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <Plus />
                  )}
                  {creating ? "Registrando…" : "Registrar webhook"}
                </Button>
              </div>
            </form>
            {createError && (
              <p className="mt-3 text-sm text-destructive">{createError}</p>
            )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>

      <CardContent className="space-y-6">
        <div className="rounded-md border border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/20 p-4 space-y-3">
          <p className="text-sm font-medium">Guía rápida: webhook.site</p>
          <ol className="text-xs text-muted-foreground space-y-2 list-decimal list-inside">
            <li>
              Abrí{" "}
              <a
                href="https://webhook.site"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-medium text-foreground"
              >
                webhook.site
              </a>{" "}
              y copiá tu URL única (ej.{" "}
              <code className="text-xs">https://webhook.site/28e43ff5-…</code>).
            </li>
            <li>
              En bazarshop → <strong>Nuevo webhook</strong> → pegá esa URL → eventos{" "}
              <code className="text-xs">*</code> → registrar.
            </li>
            <li>
              Guardá el <code className="text-xs">secret</code> que muestra +simple al
              crear (sirve para verificar{" "}
              <code className="text-xs">X-MasSimple-Signature</code> en producción).
            </li>
            <li>
              Dispará un evento: editá un shipment en <strong>Ver órdenes</strong>{" "}
              (genera <code className="text-xs">shipment.updated</code>) o creá uno
              nuevo (<code className="text-xs">shipment.created</code>).
            </li>
            <li>
              Volvé a webhook.site: deberías ver el POST con headers{" "}
              <code className="text-xs">X-MasSimple-Event-Type</code> y el JSON del
              evento.
            </li>
          </ol>
          <div className="rounded border bg-background/80 p-3 text-xs space-y-2">
            <p className="font-medium text-foreground">Seguimiento desde la DriverApp</p>
            <p className="text-muted-foreground">
              Cuando el chofer mueve sliders (en camino, entregado, etc.), +simple
              llama internamente{" "}
              <code className="text-xs">change-status-to-stop</code> — no es la API
              pública de bazarshop. Eso emite:
            </p>
            <ul className="list-disc list-inside text-muted-foreground space-y-1">
              <li>
                <code className="text-xs">route.stop.status_changed</code> — parada{" "}
                pending → in_progress → completed
              </li>
              <li>
                <code className="text-xs">shipment.status_changed</code> — envío
                in_transit → delivered, etc.
              </li>
              <li>
                <code className="text-xs">route.optimized</code> — si reordena paradas
                pending restantes
              </li>
            </ul>
            <p className="text-muted-foreground">
              Registrá el webhook con el preset{" "}
              <strong>Seguimiento chofer</strong> o eventos{" "}
              <code className="text-xs">*</code>. Si el webhook ya existía sin esos
              tipos, creá uno nuevo (no se puede editar la lista de eventos).
            </p>
          </div>
        </div>

        <div className="rounded-md border bg-muted/20 p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-medium flex items-center gap-2">
                <Inbox className="size-4" />
                Receptor local (opcional)
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Solo si querés recibir en bazarshop en lugar de webhook.site.
                Verifica <code className="text-xs">X-MasSimple-Signature</code> con{" "}
                <code className="text-xs">MASSIMPLE_WEBHOOK_SECRET</code>.
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={loadInbox}
                disabled={inboxLoading}
              >
                {inboxLoading ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <RefreshCw className="size-4" />
                )}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={clearInbox}
                disabled={!inbox?.events.length}
              >
                <Trash2 className="size-4" />
                Limpiar
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <code className="text-xs break-all rounded bg-background px-2 py-1 border flex-1 min-w-[200px]">
              {receiverUrl ?? "/api/webhooks/massimple"}
            </code>
            <Button type="button" size="sm" variant="secondary" onClick={copyReceiverUrl}>
              <Copy className="size-4" />
              {copiedUrl ? "Copiado" : "Copiar URL"}
            </Button>
            {receiverUrl && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setUrl(receiverUrl)}
              >
                Usar en registro
              </Button>
            )}
          </div>

          {inbox?.configured ? (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              Secret configurado. Eventos con firma válida se aceptan.
            </p>
          ) : (
            <p className="text-xs text-amber-800 dark:text-amber-300">
              Falta <code className="text-xs">MASSIMPLE_WEBHOOK_SECRET</code> en{" "}
              <code className="text-xs">.env.local</code>.
            </p>
          )}

          {!inbox?.publicUrl && (
            <p className="text-xs text-muted-foreground">
              Para que +simple llegue desde internet, exponé el puerto 4100 con
              ngrok (o similar) y definí{" "}
              <code className="text-xs">MASSIMPLE_WEBHOOK_PUBLIC_URL</code> en{" "}
              <code className="text-xs">.env.local</code>. Registrá esa URL
              pública + <code className="text-xs">/api/webhooks/massimple</code>.
            </p>
          )}

          {inbox && inbox.events.length > 0 ? (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Recibido</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Event ID</TableHead>
                    <TableHead className="text-right">Payload</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inbox.events.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {formatDateTime(entry.receivedAt)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{entry.eventType ?? "—"}</Badge>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs">{entry.eventId ?? "—"}</code>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setExpandedEventId((current) =>
                              current === entry.id ? null : entry.id
                            )
                          }
                        >
                          {expandedEventId === entry.id ? "Ocultar" : "Ver JSON"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Sin eventos recibidos todavía. Cuando +simple entregue a esta URL,
              aparecerán acá.
            </p>
          )}

          {expandedEventId && (
            <pre className="text-xs overflow-x-auto rounded border bg-background p-3 max-h-64">
              {JSON.stringify(
                inbox?.events.find((entry) => entry.id === expandedEventId)?.payload,
                null,
                2
              )}
            </pre>
          )}
        </div>

        {lastSecret && (
          <div className="text-sm text-amber-800 dark:text-amber-300 rounded-md border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-3 space-y-2">
            <p>
              Secret (solo se muestra una vez):{" "}
              <code className="text-xs break-all">{lastSecret}</code>
            </p>
            <p className="text-xs">
              Guardalo en un lugar seguro. En webhook.site no hace falta para ver
              eventos; lo vas a necesitar si verificás la firma en tu backend.
            </p>
          </div>
        )}

        {error && (
          <p className="text-sm text-destructive rounded-md border border-destructive/30 bg-destructive/5 p-3">
            {error}
          </p>
        )}

        {loading && webhooks.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
            <Loader2 className="size-5 animate-spin" />
            Cargando webhooks…
          </div>
        ) : webhooks.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            No hay webhooks registrados. Creá uno con el botón de arriba.
          </p>
        ) : (
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>URL</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Eventos</TableHead>
                  <TableHead>Última entrega</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {webhooks.map((hook) => (
                  <TableRow key={hook.id}>
                    <TableCell>
                      <code className="text-xs">{hook.id}</code>
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate font-medium">
                      {hook.url}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(hook.status)}>
                        {hook.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[180px] truncate text-muted-foreground text-xs">
                      {hook.events?.join(", ") ?? "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground text-xs">
                      {hook.last_delivery_at
                        ? `${formatDateTime(hook.last_delivery_at)}${
                            hook.last_delivery_status != null
                              ? ` (${hook.last_delivery_status})`
                              : ""
                          }`
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      {webhookSiteInboxUrl(hook.url) && (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          asChild
                        >
                          <a
                            href={webhookSiteInboxUrl(hook.url)!}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Ver en webhook.site
                          </a>
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openDetail(hook.id)}
                      >
                        <Eye className="size-4" />
                        Ver detalle
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <ResourceDetailDialog
          open={detailOpen}
          title={detail ? `Webhook ${detail.id}` : "Detalle del webhook"}
          loading={detailLoading}
          error={detailError}
          onClose={closeDetail}
          rows={
            detail
              ? [
                  { label: "ID", value: <code className="text-xs">{detail.id}</code> },
                  { label: "URL", value: detail.url },
                  { label: "Descripción", value: detail.description ?? "—" },
                  { label: "Estado", value: detail.status },
                  {
                    label: "Secret prefix",
                    value: detail.secret_prefix ? (
                      <code className="text-xs">{detail.secret_prefix}…</code>
                    ) : (
                      "—"
                    ),
                  },
                  {
                    label: "Eventos",
                    value: detail.events?.length
                      ? detail.events.join(", ")
                      : "—",
                  },
                  {
                    label: "Última entrega",
                    value: detail.last_delivery_at
                      ? formatDateTime(detail.last_delivery_at)
                      : "—",
                  },
                  {
                    label: "HTTP última entrega",
                    value:
                      detail.last_delivery_status != null
                        ? String(detail.last_delivery_status)
                        : "—",
                  },
                  { label: "Creado", value: formatDateTime(detail.created_at) },
                ]
              : []
          }
          raw={detail ?? undefined}
        />
      </CardContent>
    </Card>
  );
}
