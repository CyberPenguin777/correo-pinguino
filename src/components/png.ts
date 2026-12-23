import type { Carta } from "@/lib/cartas";

export async function savePng(letter: Carta) {
  const [paper, stamp, sleigh] = await Promise.all(
    ["papel.jpg", "navidad.webp", "trineo.png"].map(async (file) => {
      const img = new Image();
      img.src = "/img/" + file;
      await img.decode();
      return img;
    }),
  );
  const font = (size: number, weight: number) =>
    weight + " " + size + 'px "Nunito Variable", sans-serif';
  await document.fonts.load(font(32, 500));
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const lines: { text: string; y: number; font: string }[] = [];
  let y = 112;
  function paragraph(text: string, width: number, size = 32, weight = 500) {
    ctx.font = font(size, weight);
    for (const part of text.split(/\r\n?|\n/)) {
      let line = "";
      function flush() {
        lines.push({ text: line, y, font: ctx.font });
        y += Math.ceil(size * 1.45);
        line = "";
      }
      for (const word of part.match(/\S+|\s+/gu) ?? []) {
        if (line && ctx.measureText(line + word).width > width) flush();
        for (const char of word) {
          if (ctx.measureText(line + char).width > width) flush();
          line += char;
        }
      }
      flush();
    }
  }
  paragraph("Para " + letter.para + ",", 715, 44, 800);
  y = Math.max(y + 32, 290);
  paragraph(letter.mensaje, 944);
  y += 48;
  const bottom = y;
  paragraph("Con cariño,", 600);
  paragraph(letter.de, 600, 38, 800);
  const height = Math.max(y + 72, bottom + 200);
  // Ajusta la resolución si el mensaje contiene muchas líneas.
  const scale = Math.min(1, 8192 / height);
  canvas.width = Math.ceil(1080 * scale);
  canvas.height = Math.ceil(height * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(0, 0, 1080, height);
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = ctx.createPattern(paper, "repeat")!;
  ctx.fillRect(0, 0, 1080, height);
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(915, 154);
  ctx.rotate(0.11);
  ctx.fillStyle = "#adedc7";
  ctx.fillRect(-90, -90, 180, 180);
  ctx.drawImage(stamp, -85, -85, 170, 170);
  ctx.restore();
  ctx.drawImage(sleigh, 710, bottom - 36, 292, 160);
  ctx.fillStyle = "#202832";
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillText(line.text, 68, line.y);
  }
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw Error("PNG");
  const link = document.createElement("a");
  link.download = "carta-de-navidad.png";
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
