import Brand from "@/components/Brand";
import Snow from "@/components/Snow";
import Penguin from "@/components/Penguin";
import Editor from "@/components/Editor";
export default function Home() {
  return (
    <main className="site">
      <section className="hero">
        <header>
          <Brand />
          <a
            href="https://github.com/CyberPenguin777"
            aria-label="CyberPenguin en GitHub"
            target="_blank"
            rel="noopener"
          >
            <img width="32" height="32" alt="" src="/img/github.svg" />
          </a>
        </header>
        <Snow />
        <div className="intro">
          <h1>
            Una carta para
            <br />
            tu momento
            <br />
            especial
          </h1>
          <p>Escribe tu mensaje y compártelo con un enlace.</p>
          <a className="action" href="#crear">
            Escribir una carta <span aria-hidden>→</span>
          </a>
        </div>
        <Penguin />
        <footer>Hecho por CyberPenguin</footer>
      </section>
      <Editor />
    </main>
  );
}
