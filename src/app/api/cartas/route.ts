import { z } from "zod";
import { schema } from "@/lib/cartas";
import { save } from "@/lib/storage";
import {
  Rejected,
  failure,
  limit,
  payload,
  fingerprint,
} from "@/lib/protection";
export async function POST(req: Request) {
  try {
    await limit(req, "peticiones", 60, 60);
    const body = await payload(req);
    const result = schema
      .extend({ website: z.literal("").optional() })
      .transform(({ website, ...input }) => input)
      .safeParse(body);
    if (!result.success)
      throw new Rejected(400, "Revisa los nombres, el mensaje y las opciones.");
    const key = z.uuidv4().safeParse(req.headers.get("idempotency-key"));
    if (!key.success)
      throw new Rejected(400, "Recarga el editor para iniciar el envío.");
    const id = key.data.toLowerCase();
    await limit(req, "hora", 30, 3600, id);

    const saved = await save(
      result.data,
      id,
      fingerprint("carta", JSON.stringify(result.data)),
    );
    if (saved === "conflict")
      throw new Rejected(409, "Los datos cambiaron. Vuelve a enviar la carta.");
    if (saved === "date") throw new Rejected(400, "Elige una fecha futura.");
    return Response.json(saved, { status: 201 });
  } catch (err) {
    return failure(err, "crear");
  }
}
