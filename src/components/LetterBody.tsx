import type { Carta } from "@/lib/cartas";
export default function LetterBody({
  letter,
}: {
  letter: Omit<Carta, "musica">;
}) {
  if (letter.tema !== "navidad") return null;
  return (
    <>
      {" "}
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
    </>
  );
}
