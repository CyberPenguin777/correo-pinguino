"use client";
import { useEffect, useState, useRef } from "react";
import { motion } from "motion/react";
export default function Editor() {
  const [para, setPara] = useState(""),
    [de, setDe] = useState(""),
    [mensaje, setMensaje] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [link, setLink] = useState(""),
    [copy, setCopy] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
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
    if (busy) return;
    const data = new FormData(e.currentTarget);
    if (!para.trim() || !de.trim() || !mensaje.trim()) {
      setError("Completa los nombres y el mensaje.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/cartas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          para,
          de,
          mensaje,
          tema: "navidad",
          musica: data.has("musica"),
          apertura: data.get("fecha")
            ? new Date(String(data.get("fecha"))).toISOString()
            : null,
          clave: data.get("clave") || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.message);
        return;
      }
      setExpiresAt(json.expiresAt);
      setLink(location.origin + "/c/" + json.id);
      focusSection();
    } catch {
      setError(
        "No pudimos guardar la carta. Comprueba tu conexión e inténtalo de nuevo.",
      );
    } finally {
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
            <h2>Tu carta</h2>
            <label>
              Tema
              <select name="tema">
                <option value="navidad">Navidad</option>
              </select>
            </label>
            <div className="names">
              <label>
                Para
                <input
                  required
                  maxLength={60}
                  placeholder="Destinatario"
                  value={para}
                  onChange={(e) => setPara(e.target.value)}
                />
              </label>
              <label>
                De
                <input
                  required
                  maxLength={60}
                  placeholder="Tu nombre"
                  value={de}
                  onChange={(e) => setDe(e.target.value)}
                />
              </label>
            </div>
            <label>
              Mensaje
              <textarea
                required
                rows={5}
                maxLength={3000}
                placeholder="¿Qué quieres contarle?"
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
              />
            </label>
            <details>
              <summary>Opciones de entrega</summary>
              <label>
                <input type="checkbox" name="musica" defaultChecked /> Música al
                abrir la carta
              </label>
              <label>
                Fecha de apertura (hora local)
                <input type="datetime-local" name="fecha" />
              </label>
              <label>
                Contraseña opcional
                <input
                  name="clave"
                  type="password"
                  minLength={8}
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="Al menos 8 caracteres"
                />
              </label>
            </details>
            <p role="alert">{error}</p>
            <button disabled={busy} className="action">
              {busy ? "Guardando…" : "Generar enlace"}{" "}
              <span aria-hidden>→</span>
            </button>
            <small>
              La carta estará disponible siete días desde la entrega. Quien
              tenga el enlace podrá leerla si no añades una contraseña.
            </small>
          </form>
          <div className="stage" aria-label="Vista previa">
            <motion.article
              className="paper"
              initial={false}
              animate={{ rotate: -3 }}
            >
              <img src="/img/navidad.webp" alt="" />
              <h3>Para {para.trim() || "ti"},</h3>
              <p>{mensaje || "Aquí aparecerá tu mensaje."}</p>
              <p>
                Con cariño,
                <br />
                {de.trim() || "Tu nombre"}
              </p>
            </motion.article>
          </div>
        </>
      )}
    </section>
  );
}
