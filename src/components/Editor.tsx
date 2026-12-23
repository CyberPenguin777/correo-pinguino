"use client";
import LetterBody from "./LetterBody";
import type { Carta } from "@/lib/cartas";
import { useEffect, useState, useRef } from "react";
import { motion } from "motion/react";
export default function Editor() {
  const [tema, setTema] = useState<Carta["tema"]>("navidad");
  const [para, setPara] = useState(""),
    [de, setDe] = useState(""),
    [mensaje, setMensaje] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [link, setLink] = useState(""),
    [copy, setCopy] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const sending = useRef(false);
  const attempt = useRef({ body: "", key: "" });
  const section = useRef<HTMLElement>(null);
  const output = useRef<HTMLInputElement>(null);
  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), [link]);

  function focusSection() {
    requestAnimationFrame(() => {
      section.current?.focus({ preventScroll: true });
      section.current?.scrollIntoView();
    });
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || sending.current) return;
    const data = new FormData(e.currentTarget);
    if (!para.trim() || !de.trim() || !mensaje.trim()) {
      setError("Completa los nombres y el mensaje.");
      return;
    }
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const body = JSON.stringify({
        para,
        de,
        mensaje,
        tema,
        website: data.get("website") || "",
        musica: data.has("musica"),
        apertura: data.get("fecha")
          ? new Date(String(data.get("fecha"))).toISOString()
          : null,
        clave: data.get("clave") || null,
      });
      if (attempt.current.body !== body)
        attempt.current = { body, key: crypto.randomUUID() };
      const res = await fetch("/api/cartas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": attempt.current.key,
        },
        body,
        signal: AbortSignal.timeout(25000),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message);
        return;
      }
      attempt.current = { body: "", key: "" };
      setExpiresAt(json.expiresAt);
      setLink(location.origin + "/c/" + json.id);
      focusSection();
    } catch {
      setError(
        "No pudimos guardar la carta. Comprueba tu conexión e inténtalo de nuevo.",
      );
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      window.clearTimeout(copyTimer.current);
      setCopy("Enlace copiado.");
      copyTimer.current = window.setTimeout(() => setCopy(""), 2000);
    } catch {
      window.clearTimeout(copyTimer.current);
      output.current?.select();
      setCopy("Selecciona y copia el enlace.");
    }
  }
  return (
    <section
      id="crear"
      ref={section}
      tabIndex={-1}
      aria-label="Editor de cartas"
      className={link ? "sent" : "compose"}
    >
      {link ? (
        <>
          <div className="result">
            <h2>
              ¡Tu carta está
              <br />
              lista para enviar!
            </h2>
            <p>Comparte el enlace con {para.trim()} para que pueda abrirla.</p>
            <input
              aria-label="Enlace de la carta"
              ref={output}
              value={link}
              readOnly
              onFocus={(e) => e.target.select()}
            />
            {expiresAt && (
              <small className="block mt-3">
                Disponible hasta el{" "}
                {new Date(expiresAt).toLocaleString("es-MX", {
                  dateStyle: "long",
                  timeStyle: "short",
                })}{" "}
                (hora local).
              </small>
            )}
            <div className="actions">
              <button className="action" onClick={copyLink}>
                Copiar enlace
              </button>
              <a href={link} target="_blank" rel="noopener">
                Ver carta
              </a>
            </div>
            <p role="status" className="min-h-[1.5em]">
              {copy}
            </p>
            <button
              className="secondary"
              onClick={() => {
                setLink("");
                setCopy("");
                setDe("");
                setMensaje("");
                setPara("");
                focusSection();
              }}
            >
              Escribir otra carta
            </button>
          </div>
          <div className="mascot">
            <img src="/img/fiesta.webp" alt="" />
            <img className="sent-letter" src="/img/sobre.svg" alt="" />
          </div>
        </>
      ) : (
        <>
          <form
            onInvalid={(e) => {
              const panel = (e.target as HTMLElement).closest("details");
              if (panel) panel.open = true;
            }}
            onSubmit={submit}
          >
            <div className="fields">
              <h2>Tu carta</h2>
              <input
                name="website"
                tabIndex={-1}
                aria-hidden="true"
                autoComplete="off"
                style={{
                  position: "absolute",
                  left: "-10000px",
                  width: 1,
                  height: 1,
                }}
              />
              <label htmlFor="tema">Tema</label>
              <select
                id="tema"
                name="tema"
                value={tema}
                onChange={(e) => setTema(e.target.value as Carta["tema"])}
              >
                <option value="navidad">Navidad</option>
              </select>

              <div className="names">
                <div>
                  <label htmlFor="para">Para</label>
                  <input
                    id="para"
                    required
                    maxLength={60}
                    placeholder="Destinatario"
                    value={para}
                    onChange={(e) => setPara(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="de">De</label>
                  <input
                    id="de"
                    required
                    maxLength={60}
                    placeholder="Tu nombre"
                    value={de}
                    onChange={(e) => setDe(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <span className="flex justify-between items-baseline">
                  <label htmlFor="mensaje">Mensaje</label>
                  <span
                    aria-hidden="true"
                    className="text-sm tabular-nums font-medium"
                  >
                    {mensaje.length} / 3 000
                  </span>
                </span>
                <textarea
                  id="mensaje"
                  required
                  rows={5}
                  maxLength={3000}
                  aria-description="Máximo de 3 000 caracteres"
                  placeholder="¿Qué quieres contarle?"
                  value={mensaje}
                  onChange={(e) => setMensaje(e.target.value)}
                />
              </div>
            </div>{" "}
            <div className="stage" aria-label="Vista previa">
              <motion.div
                className="paper-scroll"
                initial={false}
                animate={{ rotate: -3 }}
              >
                <article className="paper">
                  <LetterBody
                    letter={{
                      tema,
                      para: para.trim() || "ti",
                      de: de.trim() || "Tu nombre",
                      mensaje: mensaje || "Aquí aparecerá tu mensaje.",
                    }}
                  />{" "}
                </article>
              </motion.div>
            </div>
            <div className="delivery">
              <small className="privacy">
                Sin contraseña, cualquiera con el enlace podrá leer la carta.
                Puedes añadir una en las opciones de entrega.
              </small>
              <details>
                <summary>Opciones de entrega</summary>
                <label>
                  <input type="checkbox" name="musica" defaultChecked /> Música
                  al abrir la carta
                </label>
                <label htmlFor="fecha">Fecha de apertura (hora local)</label>
                <input id="fecha" type="datetime-local" name="fecha" />

                <label htmlFor="clave">Contraseña opcional</label>
                <input
                  id="clave"
                  name="clave"
                  type="password"
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="Al menos 8 caracteres"
                />
              </details>
              <p role="alert">{error}</p>
              <button disabled={busy} className="action">
                {busy ? "Guardando…" : "Generar enlace"}{" "}
                <span aria-hidden>→</span>
              </button>
              <small>
                La carta estará disponible siete días desde la entrega.
              </small>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
