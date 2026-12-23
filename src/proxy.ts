import { limit, failure } from "./lib/protection";
export async function proxy(req: Request) {
  try {
    await limit(req, "lectura", 60, 60);
  } catch (err) {
    return failure(err, "lectura");
  }
}
export const config = { matcher: "/c/:path*" };
