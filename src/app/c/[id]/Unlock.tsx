"use client";
import { useState } from "react";
import Recipient from "@/components/Recipient";
import type { Carta } from "@/lib/cartas";

export default function Unlock({ id }: { id: string }) {
  const [letter, setLetter] = useState<Carta>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  if (letter) return <Recipient letter={letter} />;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const pwd = String(new FormData(e.currentTarget).get("clave"));
        setPending(true);
        try {
          const response = await fetch("/api/abrir", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, password: pwd }),
          });
          const result = await response.json();
          if (response.ok) setLetter(result);
          else setError(result.message);
        } catch {
          setError("No pudimos abrir la carta. Inténtalo más tarde.");
        } finally {
          setPending(false);
        }
      }}
    >
      <h1>Esta carta tiene contraseña</h1>
      <label>
        Contraseña
        <input type="password" name="clave" maxLength={128} required />
      </label>
      <button className="action" disabled={pending}>
        Continuar
      </button>
      <p role="alert">{error}</p>
    </form>
  );
}
