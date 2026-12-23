"use client";
import { useState } from "react";
import Recipient from "@/components/Recipient";
import type { Carta } from "@/lib/cartas";
import { unlock } from "./actions";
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
          const result = await unlock(id, pwd);
          if (result) setLetter(result);
          else setError("Revisa la contraseña.");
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
