import "server-only";
import { createClient } from "@supabase/supabase-js";
import { mkdir, readFile, writeFile, link, unlink } from "node:fs/promises";
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { schema } from "./cartas";
import type { z } from "zod";
type Input = z.infer<typeof schema>;
type Row = Input & { id: string; creada: string };
function expires(row: Pick<Row, "creada" | "apertura">) {
  return new Date(
    Date.parse(row.apertura ?? row.creada) + 168 * 3600000,
  ).toISOString();
}
const derive = promisify(scrypt);
async function hash(password: string, salt = randomBytes(16).toString("hex")) {
  const key = (await derive(password, salt, 64)) as Buffer;
  return salt + "." + key.toString("hex");
}
export function db() {
  const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
  if (url && key)
    return createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  if (process.env.VERCEL || process.env.NODE_ENV === "production" || url || key)
    throw Error("Falta configurar Supabase");
  return null;
}
export async function save(input: Input, envio: string, huella: string) {
  const client = db();
  type Receipt = Pick<Row, "id" | "creada" | "apertura"> & { huella: string };
  function receipt(r: Receipt) {
    if (r.huella !== huella) return "conflict" as const;
    return { id: r.id, expiresAt: expires(r) };
  }
  async function previous() {
    if (client) {
      const { data, error } = await client
        .from("cartas")
        .select("id,creada,apertura,huella")
        .eq("envio", envio)
        .maybeSingle();
      if (error) throw error;
      return data as Receipt | null;
    }
    try {
      return JSON.parse(
        await readFile(".local/envio-" + envio, "utf8"),
      ) as Receipt;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
      return null;
    }
  }
  const existing = await previous();
  if (existing) return receipt(existing);
  if (input.apertura && Date.parse(input.apertura) <= Date.now())
    return "date" as const;
  const row = {
    ...input,
    creada: new Date().toISOString(),
    id: randomUUID(),
    envio,
    huella,
    clave: input.clave ? await hash(input.clave) : null,
  };
  if (client) {
    const { error } = await client.from("cartas").insert(row);
    if (!error) return receipt(row);
    if (error.code !== "23505") throw error;
  } else {
    await mkdir(".local", { recursive: true, mode: 0o700 });
    const file = ".local/" + row.id + ".json";
    await writeFile(file, JSON.stringify(row), { flag: "wx", mode: 0o600 });
    try {
      await link(file, ".local/envio-" + envio);
      return receipt(row);
    } catch (err) {
      await unlink(file);
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
    }
  }
  // Si dos procesos guardaron a la vez, devuelve el enlace que ganó la inserción.
  const winner = await previous();
  if (!winner) throw Error();
  return receipt(winner);
}
async function load(id: string): Promise<Row | null> {
  if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)) return null;
  const client = db();
  if (client) {
    const { data, error } = await client
      .from("cartas")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data as Row | null;
  }
  try {
    return JSON.parse(await readFile(".local/" + id + ".json", "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}
export async function access(id: string, password?: string) {
  const row = await load(id);
  if (!row) return null;
  if (!row.creada || Date.parse(expires(row)) <= Date.now())
    return { state: "expired" } as const;
  if (row.apertura && Date.parse(row.apertura) > Date.now())
    return { state: "wait", date: row.apertura } as const;
  if (row.clave) {
    if (!password || password.length > 128) return { state: "locked" } as const;
    const value = await hash(password, row.clave.split(".")[0]);
    if (!timingSafeEqual(Buffer.from(row.clave), Buffer.from(value)))
      return { state: "locked" } as const;
  }
  const { para, de, mensaje, tema, musica } = row;
  return {
    state: "ready",
    letter: { para, de, mensaje, tema, musica },
  } as const;
}
