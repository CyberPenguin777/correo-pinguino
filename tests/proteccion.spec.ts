import { test, expect } from "@playwright/test";
test("Los reintentos comparten enlace y el texto se muestra literalmente", async ({
  request,
  page,
  baseURL,
}) => {
  const key = crypto.randomUUID();
  const headers = { Origin: baseURL!, "Idempotency-Key": key };
  const data = {
    para: "Prueba",
    de: "O'Connor",
    mensaje: "<b>Feliz Navidad</b> & familia",
    tema: "navidad",
    musica: false,
    clave: null,
    apertura: null,
  };
  const post = () => request.post("/api/cartas", { data, headers });
  const replies = await Promise.all(Array.from({ length: 6 }, post));
  const ids = await Promise.all(
    replies.map(async (r) => {
      expect(r.status()).toBe(201);
      return (await r.json()).id;
    }),
  );
  expect(new Set(ids).size).toBe(1);
  await page.goto("/c/" + ids[0]);
  await expect(page.locator("article p").first()).toHaveText(data.mensaje);
  await expect(page.locator("article b")).toHaveCount(0);
  expect(
    (
      await request.post("/api/cartas", {
        headers,
        data: { ...data, de: "Otro" },
      })
    ).status(),
  ).toBe(409);
  expect(
    (
      await request.post("/api/cartas", {
        headers: { ...headers, Origin: "https://example.org" },
        data,
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/cartas", {
        headers,
        data: { ...data, mensaje: "x".repeat(25000) },
      })
    ).status(),
  ).toBe(413);
  const id = crypto.randomUUID();
  for (let i = 0; i < 6; i++) {
    const r = await request.post("/api/abrir", {
      headers,
      data: { id, password: "ejemplo" },
    });
    expect(r.status()).toBe(i === 5 ? 429 : 403);
    if (i === 5) expect(Number(r.headers()["retry-after"])).toBeGreaterThan(0);
  }
});

test("Las cuotas de creación se aplican a envíos distintos", async ({
  request,
  baseURL,
}) => {
  const data = {
    para: "Sol",
    de: "Luz",
    tema: "navidad",
    mensaje: "Prueba",
    musica: false,
    clave: null,
    apertura: null,
  };
  const send = (key: string, website = "") =>
    request.post("/api/cartas", {
      data: { ...data, website },
      headers: { Origin: baseURL!, "Idempotency-Key": key },
    });
  expect((await send(crypto.randomUUID(), "ejemplo")).status()).toBe(400);
  let last = 0;
  for (let i = 0; i < 6; i++) {
    const r = await send(crypto.randomUUID());
    last = r.status();
    if (last === 429) {
      expect(Number(r.headers()["retry-after"])).toBeGreaterThan(0);
      break;
    }
    expect(last).toBe(201);
  }
  expect(last).toBe(429);
});
