import { z } from "zod";
import { access } from "@/lib/storage";
import { Rejected, failure, limit, payload } from "@/lib/protection";
export async function POST(req: Request) {
  try {
    await limit(req, "aperturas", 30, 60);
    const parsed = z
      .object({ id: z.uuidv4(), password: z.string().min(1).max(128) })
      .strict()
      .safeParse(await payload(req));
    if (!parsed.success) throw new Rejected(400, "Revisa la contraseña.");
    const id = parsed.data.id.toLowerCase();
    await limit(req, "clave:" + id, 5, 900);
    const result = await access(id, parsed.data.password);
    if (result?.state !== "ready")
      throw new Rejected(403, "Revisa la contraseña.");
    return Response.json(result.letter, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    return failure(err, "abrir");
  }
}
