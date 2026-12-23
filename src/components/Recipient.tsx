"use client";
import { useEffect, useRef, useState } from "react";
import type { Carta } from "@/lib/cartas";
import { setup } from "./envelope";
import Snow from "./Snow";
import Brand from "./Brand";
export default function Recipient({ letter }: { letter: Carta }) {
  const [failed, setFailed] = useState(false);
  async function download() {
    setFailed(false);
    try {
      const { savePng } = await import("./png");
      await savePng(letter);
    } catch {
      setFailed(true);
    }
  }
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => setup(root.current!, letter.musica), [letter.musica]);
  return (
    <div className="received" ref={root}>
      <header>
        <Brand />
        <button
          id="music"
          aria-pressed={letter.musica}
          aria-label="Música al abrir"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          >
            <path d="M2 9h4l6-5v16l-6-5H2Z" />
            <path className="off" d="m16 10 6 6m0-6-6 6" />
            <path className="on" d="M16 9q3 3 0 6m3-9q6 6 0 12" />
          </svg>
          <span>{letter.musica ? "Con música" : "Sin música"}</span>
        </button>
      </header>
      <img className="view" alt="" src="/img/pueblo.png" />
      <Snow />
      <main>
        <div id="closed">
          <h1>Para {letter.para}</h1>
          <p className="from">De {letter.de}</p>
          <button id="open" aria-label="Abrir la carta">
            <span className="env">
              <svg viewBox="0 0 456 300">
                <rect width="456" height="300" rx="14" fill="#780f21" />
              </svg>
              <span className="wing left"></span>
              <span className="wing right"></span>
              <svg viewBox="0 0 456 300">
                <path
                  fill="#8e1d30"
                  d="M2 293L228 110 454 293Q451 300 442 300H14Q5 300 2 293"
                />
                <path
                  fill="#a92839"
                  d="M3 294L212 137Q228 124 244 137L453 294Q450 300 442 300H14Q6 300 3 294"
                />
              </svg>
              <svg className="lid" viewBox="0 0 456 300">
                <path
                  fill="#6b1124"
                  d="M0 15L210 196Q228 210 246 196L456 15Z"
                />
                <path
                  fill="#981c2e"
                  d="M0 13Q0 0 14 0H442Q456 0 456 13L243 182Q228 194 213 182Z"
                />
                <path
                  fill="none"
                  stroke="#f2bd8788"
                  strokeWidth="1.5"
                  strokeDasharray="6 6"
                  d="M13 11L228 181 443 11"
                />
              </svg>
              <span className="seal">
                <img src="/img/sello.png" alt="" />
              </span>
            </span>
            <span className="hint">Toca el sobre para abrirlo</span>
          </button>
        </div>
        <div id="opened" hidden>
          <article>
            <img className="stamp" src="/img/navidad.webp" alt="" />
            <h2>Para {letter.para},</h2>
            <p className="whitespace-pre-wrap">{letter.mensaje}</p>
            <picture>
              <source
                media="(prefers-reduced-motion: reduce)"
                srcSet="/img/trineo.png"
              />
              <img className="sleigh" alt="" src="/img/trineo.gif" />
            </picture>
            <p>
              Con cariño,
              <br />
              <span className="signed">{letter.de}</span>
            </p>
          </article>
          <div className="letter-actions">
            <button onClick={download} className="hint">
              Descargar PNG
            </button>
            <button id="close" className="hint">
              Cerrar la carta
            </button>
          </div>
          {failed && (
            <p role="alert">
              No pudimos generar la imagen. Vuelve a intentarlo.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
