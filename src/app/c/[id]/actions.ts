"use server";
import { access } from "@/lib/storage";
export async function unlock(id: string, password: string) {
  if (typeof id !== "string" || typeof password !== "string") return null;
  const result = await access(id, password);
  return result?.state === "ready" ? result.letter : null;
}
