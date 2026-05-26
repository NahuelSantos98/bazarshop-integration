import { NextRequest, NextResponse } from "next/server";

const BASE_URL = (
  process.env.MASSIMPLE_API_URL ?? "http://localhost:3000/v1"
).replace(/\/$/, "");
const API_KEY = process.env.MASSIMPLE_API_KEY ?? "";
const DC_ID = process.env.MASSIMPLE_DC_ID ?? "";

function maybeInjectDistributionCenter(
  targetPath: string,
  method: string,
  rawBody: string | undefined
) {
  if (!rawBody || method !== "POST" || !DC_ID) return rawBody;

  const dcPaths = new Set([
    "shipments",
    "routes",
    "drivers",
    "vehicles",
    "assignments",
  ]);
  if (!dcPaths.has(targetPath)) return rawBody;

  try {
    const parsed = JSON.parse(rawBody) as Record<string, unknown>;
    if (parsed.distribution_center_id || parsed.origin_distribution_center_id) {
      return rawBody;
    }

    if (targetPath === "shipments") {
      parsed.origin_distribution_center_id = DC_ID;
    } else {
      parsed.distribution_center_id = DC_ID;
    }

    return JSON.stringify(parsed);
  } catch {
    return rawBody;
  }
}

async function proxy(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const targetPath = path.join("/");
  const url = `${BASE_URL}/${targetPath}${req.nextUrl.search}`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${API_KEY}`,
  };

  const contentType = req.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;

  const idempotencyKey = req.headers.get("idempotency-key");
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  let body =
    req.method !== "GET" && req.method !== "HEAD"
      ? await req.text()
      : undefined;

  body = maybeInjectDistributionCenter(targetPath, req.method, body);

  console.log(`[+simple proxy] ${req.method} ${url}`, body ?? "");

  const started = Date.now();

  try {
    const res = await fetch(url, { method: req.method, headers, body });
    const text = await res.text();
    const durationMs = Date.now() - started;

    console.log(
      `[+simple proxy] ${req.method} ${url} → ${res.status} (${durationMs}ms)`,
      text.slice(0, 500)
    );

    if (res.status === 204 || res.status === 205) {
      return new NextResponse(null, { status: res.status });
    }

    return new NextResponse(text, {
      status: res.status,
      headers: {
        "Content-Type":
          res.headers.get("Content-Type") ?? "application/json",
      },
    });
  } catch (err) {
    const durationMs = Date.now() - started;
    const message = err instanceof Error ? err.message : String(err);

    console.error(
      `[+simple proxy] ${req.method} ${url} → ERROR (${durationMs}ms)`,
      message
    );

    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
