import { access } from "@/lib/storage";
import Recipient from "@/components/Recipient";
import Unlock from "./Unlock";
import "./received.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Tienes una carta",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await access(id).catch(() => undefined);
  if (result?.state === "ready") return <Recipient letter={result.letter} />;
  return (
    <main className="gate">
      <div className="panel">
        {result?.state === "locked" ? (
          <Unlock id={id} />
        ) : result?.state === "wait" ? (
          <>
            <h1>Tu carta llegará pronto</h1>
            <p>
              Podrás abrirla el{" "}
              {new Date(result.date).toLocaleString("es-MX", {
                timeZone: "UTC",
                dateStyle: "long",
                timeStyle: "short",
              })}{" "}
              UTC.
            </p>
            <a href={"/c/" + id}>Volver a comprobar</a>
          </>
        ) : result?.state === "expired" ||
          (result === null &&
            /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id)) ? (
          <>
            <img
              src="/img/navidad.webp"
              alt=""
              width="116"
              className="mx-auto mb-4"
            />
            <h1>
              {result
                ? "Esta carta ha caducado"
                : "Esta carta ya no está disponible"}
            </h1>
            <p>
              Las cartas se eliminan siete días después de su entrega. Si
              recibiste el enlace hace poco, comprueba que esté completo.
            </p>
          </>
        ) : result === null ? (
          <>
            <h1>No encontramos esta carta</h1>
            <p>Comprueba que el enlace esté completo.</p>
          </>
        ) : (
          <p>
            No se pudo cargar la carta. Vuelve a intentarlo en unos minutos.
          </p>
        )}
      </div>
    </main>
  );
}
