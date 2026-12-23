import { schema } from "@/lib/cartas";
import { save } from "@/lib/storage";
export async function POST(req: Request) {
  const error = (message: string, status: number) =>
    Response.json({ message }, { status });
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return error("Formato incorrecto.", 415);
  if (Number(req.headers.get("content-length")) > 24576)
    return error("La carta es demasiado larga.", 413);
  const result = schema.safeParse(await req.json().catch(() => null));
  if (!result.success)
    return error("Revisa los nombres, el mensaje y las opciones.", 400);
  if (result.data.apertura && Date.parse(result.data.apertura) <= Date.now())
    return error("Elige una fecha futura.", 400);
  try {
    return Response.json({ id: await save(result.data) }, { status: 201 });
  } catch {
    return error(
      "No pudimos guardar la carta. Inténtalo de nuevo en unos minutos.",
      503,
    );
  }
}
