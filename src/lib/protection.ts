import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { db } from "./storage";

export class Rejected extends Error {
  constructor(
    public status: number,
    message: string,
    public retry = 0,
  ) {
    super(message);
  }
}
export function failure(err: unknown, operation: string) {
  const known = err instanceof Rejected;
  const status = known ? err.status : 503;
  if (status >= 500 || status === 429)
    console.warn(JSON.stringify({ operation, status }));
  return Response.json(
    {
      message: known
        ? err.message
        : "Servicio temporalmente no disponible. Inténtalo de nuevo.",
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...(known && err.retry ? { "Retry-After": String(err.retry) } : {}),
      },
    },
  );
}
export function fingerprint(scope: string, value: string) {
  const secret =
    process.env.SUPABASE_SECRET_KEY ||
    (process.env.NODE_ENV === "development" ? "local" : null);
  if (!secret) throw Error();
  return createHmac("sha256", secret)
    .update(scope + "\0" + value)
    .digest("hex");
}
const local = new Map<string, { time: number; id: string | null }[]>();
export async function limit(
  req: Request,
  kind: string,
  max: number,
  seconds: number,
  id: string | null = null,
) {
  const ip = process.env.VERCEL
    ? req.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim()
    : "127.0.0.1";
  if (!ip || !isIP(ip)) throw Error();
  const group = fingerprint(kind, ip);
  const client = db();
  let retry = 0;
  if (client) {
    const { data, error } = await client.rpc("reservar_cuota", {
      grupo_id: group,
      maximo: max,
      segundos: seconds,
      operacion: id,
    });
    if (error || typeof data !== "number") throw Error();
    retry = data;
  } else {
    const now = Date.now();
    const entries = (local.get(group) || []).filter(
      (x) => now - x.time < seconds * 1000,
    );
    if (id && entries.some((x) => x.id === id)) return;
    if (entries.length >= max)
      retry = Math.ceil((entries[0].time + seconds * 1000 - now) / 1000);
    else if (
      id &&
      entries.length >= 5 &&
      entries[entries.length - 5].time > now - 60000
    )
      retry = Math.ceil(
        (entries[entries.length - 5].time + 60000 - now) / 1000,
      );
    else entries.push({ time: now, id });
    local.set(group, entries);
  }
  if (retry)
    throw new Rejected(
      429,
      "Demasiadas solicitudes. Espera " +
        retry +
        " segundos antes de volver a intentarlo.",
      retry,
    );
}
export async function payload(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (
    !origin ||
    origin !==
      (process.env.VERCEL ? "https:" : new URL(req.url).protocol) +
        "//" +
        host ||
    (req.headers.has("sec-fetch-site") &&
      req.headers.get("sec-fetch-site") !== "same-origin")
  )
    throw new Rejected(403, "Recarga la página e inténtalo de nuevo.");
  if (
    req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
      "application/json" ||
    req.headers.has("content-encoding")
  )
    throw new Rejected(415, "Formato incorrecto.");
  const reader = req.body?.getReader();
  const invalid = new Rejected(400, "Revisa los datos e inténtalo de nuevo.");
  if (!reader) throw invalid;
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 24576) {
      await reader.cancel();
      throw new Rejected(413, "La solicitud es demasiado grande.");
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)),
    ) as unknown;
  } catch {
    throw invalid;
  }
}
