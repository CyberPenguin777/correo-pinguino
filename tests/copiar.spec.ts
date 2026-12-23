import { test, expect } from "@playwright/test";

test("El aviso desaparece dos segundos después de la última copia", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/cartas", (route) =>
    route.fulfill({ status: 201, json: { id: "prueba" } }),
  );
  await page.goto("/");
  await page.getByPlaceholder("Destinatario").fill("Sol");
  await page.getByPlaceholder("Tu nombre").fill("Luz");
  await page.locator("textarea").fill("Feliz Navidad");
  await page.getByRole("button", { name: /Generar enlace/ }).click();
  const button = page.getByRole("button", { name: "Copiar enlace" });
  const status = page.getByRole("status");
  await button.click();
  await expect(status).toHaveText("Enlace copiado.");
  await page.waitForTimeout(1200);
  await button.click();
  await page.waitForTimeout(1100);
  await expect(status).toHaveText("Enlace copiado.");
  await expect(status).toBeEmpty({ timeout: 1800 });
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    page.url().split("#")[0] + "c/prueba",
  );
});
