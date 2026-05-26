import { NextRequest, NextResponse } from "next/server";
import { addWebhookEvent } from "@/lib/webhook-inbox";
import { verifySignatureHeader } from "@/lib/webhook-signature";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const secret = process.env.MASSIMPLE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "MASSIMPLE_WEBHOOK_SECRET is not configured" },
      { status: 503 }
    );
  }

  const rawBody = await req.text();
  const signature = req.headers.get("X-MasSimple-Signature");

  const valid = verifySignatureHeader({
    header: signature,
    body: rawBody,
    secret,
  });

  if (!valid) {
    console.warn("[+simple webhook] rejected: invalid signature");
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "invalid json body" }, { status: 400 });
  }

  const event = addWebhookEvent({
    receivedAt: new Date().toISOString(),
    eventId: req.headers.get("X-MasSimple-Event-Id") ?? undefined,
    eventType: req.headers.get("X-MasSimple-Event-Type") ?? undefined,
    signatureVerified: true,
    payload,
  });

  console.log(
    `[+simple webhook] verified ${event.eventType ?? "event"} ${event.eventId ?? ""}`
  );

  return NextResponse.json({ ok: true });
}
