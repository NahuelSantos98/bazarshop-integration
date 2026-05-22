"use client";

import { useState } from "react";
import { Terminal, Trash2, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { apiLog, useApiLogs } from "@/lib/api-log";
import { massimpleApi } from "@/lib/massimple-api";

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

function statusVariant(status?: number, error?: string) {
  if (error) return "destructive" as const;
  if (!status) return "outline" as const;
  if (status >= 200 && status < 300) return "default" as const;
  return "destructive" as const;
}

function JsonBlock({ value }: { value: unknown }) {
  if (value === undefined) return null;

  return (
    <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs leading-relaxed">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

export function ApiLogPanel() {
  const entries = useApiLogs();
  const [testing, setTesting] = useState(false);

  const testConnection = async () => {
    setTesting(true);
    try {
      await massimpleApi.whoami();
    } catch {
      // logged via apiLog
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Terminal className="size-5" />
            Log de API
          </CardTitle>
          <CardDescription>
            Cada request a +simple queda registrado acá y en la consola del
            navegador. Usá el proxy local para no exponer la API key.
          </CardDescription>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            onClick={testConnection}
            disabled={testing}
          >
            <Wifi />
            {testing ? "Probando…" : "GET /whoami"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => apiLog.clear()}
            disabled={entries.length === 0}
          >
            <Trash2 />
            Limpiar
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {entries.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8 text-center">
            Todavía no hay llamadas. Probá la conexión o ejecutá acciones que
            usen la API (Despacho, Flota, etc.).
          </p>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => (
              <Collapsible key={entry.id}>
                <div className="rounded-md border">
                  <CollapsibleTrigger className="flex w-full items-center gap-3 p-3 text-left hover:bg-muted/40">
                    <Badge variant="outline" className="font-mono shrink-0">
                      {entry.method}
                    </Badge>
                    <code className="flex-1 truncate text-sm">{entry.path}</code>
                    <Badge variant={statusVariant(entry.status, entry.error)}>
                      {entry.error ?? entry.status ?? "?"}
                    </Badge>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {entry.durationMs}ms
                    </span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {formatTime(entry.timestamp)}
                    </span>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="space-y-2 border-t bg-muted/20 p-3">
                      {entry.requestBody !== undefined && (
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-muted-foreground">
                            Request
                          </p>
                          <JsonBlock value={entry.requestBody} />
                        </div>
                      )}
                      {(entry.responseBody !== undefined || entry.error) && (
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-muted-foreground">
                            {entry.error ? "Error" : "Response"}
                          </p>
                          <JsonBlock
                            value={entry.error ?? entry.responseBody}
                          />
                        </div>
                      )}
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
