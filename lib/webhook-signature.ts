import crypto from "crypto";

export function verifySignatureHeader({
  header,
  body,
  secret,
  maxAgeSeconds = 300,
}: {
  header: string | null;
  body: string;
  secret: string;
  maxAgeSeconds?: number;
}): boolean {
  if (typeof header !== "string") return false;

  const parts = Object.fromEntries(
    header.split(",").map((part) => {
      const idx = part.indexOf("=");
      return idx === -1 ? [part, ""] : [part.slice(0, idx).trim(), part.slice(idx + 1)];
    })
  );

  const ts = Number(parts.t);
  if (!Number.isFinite(ts)) return false;

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - ts) > maxAgeSeconds) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${ts}.${body}`)
    .digest("hex");

  const provided = parts.v1 || "";
  if (provided.length !== expected.length) return false;

  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
}
