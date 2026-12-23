import { test, expect } from "@playwright/test";
for (const width of [1440, 390]) {
  test("Recorrido de la carta en " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const shot = async (name: string) => {
      await page.screenshot({ path: "test-results/" + width + name + ".png" });
      expect(
        await page.evaluate(() => document.body.scrollWidth),
      ).toBeLessThanOrEqual(width);
    };
    await shot("home");
    await page
      .getByText("Escribir una carta", { exact: false })
      .first()
      .click();
    await page.waitForFunction(
      () => document.querySelector("#crear")!.getBoundingClientRect().top < 2,
    );
    await page.getByPlaceholder("Destinatario").fill("Sofía");
    await page.getByPlaceholder("Tu nombre").fill("Pedro");
    await page
      .locator("textarea")
      .fill(
        "Este año, mi parte favorita de la Navidad será volver a casa y preparar contigo las galletas de jengibre. ¡Guárdame la primera!",
      );
    await page.waitForTimeout(750);
    await shot("editor");
    await page.getByRole("button", { name: /Generar enlace/ }).click();
    const link = page.getByLabel("Enlace de la carta");
    await expect(link).toBeVisible();
    await page.waitForTimeout(650);
    await shot("sent");
    await page.goto(await link.inputValue());
    await page.waitForLoadState("networkidle");
    await shot("closed");
    await page.locator("#open").click();
    await expect(page.locator("#close")).toBeEnabled();
    await expect(page.locator("#opened")).not.toHaveAttribute("inert", "");
    await expect(page.locator("article")).toContainText("galletas");
    await shot("opened");
    await page.locator("#close").click();
    await expect(page.locator("#opened")).toBeHidden();
    expect(errors).toEqual([]);
  });
}
test("Validación, contraseña y entrega programada", async ({
  page,
  request,
}) => {
  const input = {
    para: "Sol",
    de: "Luz",
    mensaje: "Mensaje privado de prueba",
    tema: "navidad",
    musica: false,
    clave: "ochoLetras",
    apertura: null,
  };
  const save = async (data: object) =>
    request.post("/api/cartas", {
      data,
      headers: {
        Origin: "http://127.0.0.1:3100",
        "Idempotency-Key": crypto.randomUUID(),
      },
    });
  expect((await save({ ...input, mensaje: " " })).status()).toBe(400);
  const { id } = await (await save(input)).json();
  const res = await page.goto("/c/" + id);
  expect(await res!.text()).not.toContain(input.mensaje);
  await page.getByLabel("Contraseña").fill("incorrecta");
  await page.getByText("Continuar").click();
  await expect(page.locator("form [role=alert]")).toContainText("Revisa");
  await page.getByLabel("Contraseña").fill(input.clave);
  await page.getByText("Continuar").click();
  await expect(page.locator("#open")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("#open").click();
  await expect(page.locator("article")).toBeVisible();
  const downloading = page.waitForEvent("download");
  await page.getByText("Descargar PNG").click();
  expect((await downloading).suggestedFilename()).toBe("carta-de-navidad.png");
  const apertura = new Date(Date.now() + 3600000).toISOString();
  const future = await (
    await save({
      ...input,
      apertura,
    })
  ).json();
  expect(Date.parse(future.expiresAt) - Date.parse(apertura)).toBe(
    168 * 3600000,
  );
  const delayed = await page.goto("/c/" + future.id);
  expect(await delayed!.text()).not.toContain(input.mensaje);
  await expect(page.locator("h1")).toContainText("pronto");
});
