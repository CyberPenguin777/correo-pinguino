"use client";
import { useEffect, useRef } from "react";
export default function Penguin() {
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = target.current!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;
    let stopped = false;
    async function update() {
      dispose?.();
      if (stopped || reduce.matches) return;
      try {
        const { mount } = await import("./dance");
        if (stopped || reduce.matches) return;
        dispose = mount(host);
      } catch {
        /* La imagen estática mantiene la portada disponible. */
      }
    }
    update();
    reduce.addEventListener("change", update);
    return () => {
      stopped = true;
      reduce.removeEventListener("change", update);
      dispose?.();
    };
  }, []);
  return (
    <div className="mascot" ref={target}>
      <img src="/img/fiesta.webp" alt="Pingüino con gorro de fiesta" />
    </div>
  );
}
