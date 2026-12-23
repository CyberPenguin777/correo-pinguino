import "@fontsource-variable/nunito/index.css";
import "./globals.css";
export const metadata = {
  title: "Correo Pingüino",
  description: "Escribe una carta y compártela con un enlace.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
