import { NextResponse } from "next/server";
import { clearWebhookInbox, getWebhookInbox } from "@/lib/webhook-inbox";

export const dynamic = "force-dynamic";

const RECEIVER_PATH = "/api/webhooks/massimple";

export async function GET() {
  const publicBase = process.env.MASSIMPLE_WEBHOOK_PUBLIC_URL?.replace(/\/$/, "") ?? null;

  return NextResponse.json({
    configured: Boolean(process.env.MASSIMPLE_WEBHOOK_SECRET),
    receiverPath: RECEIVER_PATH,
    publicUrl: publicBase ? `${publicBase}${RECEIVER_PATH}` : null,
    events: getWebhookInbox(),
  });
}

export async function DELETE() {
  clearWebhookInbox();
  return NextResponse.json({ ok: true });
}
