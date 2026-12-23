import { z } from "zod";
const name = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[^\r\n]+$/);
export const schema = z
  .object({
    tema: z.literal("navidad"),
    para: name,
    de: name,
    mensaje: z.string().trim().min(1).max(3000),
    musica: z.boolean(),
    apertura: z.iso.datetime().nullable(),
    clave: z.string().min(8).max(128).nullable(),
  })
  .strict();
export type Carta = Omit<z.infer<typeof schema>, "clave" | "apertura">;
