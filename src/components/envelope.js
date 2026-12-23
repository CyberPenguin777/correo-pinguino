export function setup(root, enabled) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const el = (id) => root.querySelector("#" + id),
    music = el("music");
  let ctx,
    timer,
    step = 0,
    allow = enabled;
  const notes = [
    76, 79, 83, 86, 0, 83, 81, 79, 76, 0, 74, 71, 72, 76, 79, 83, 0, 79, 78, 74,
    71, 74, 0, 0,
  ];
  function bell(midi, vol) {
    const t = ctx.currentTime;
    for (const [ratio, level] of [
      [1, 1],
      [2, 0.18],
      [3.01, 0.05],
    ]) {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = 440 * 2 ** ((midi - 69) / 12) * ratio;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(vol * level, t + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.00001, t + 2.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(t + 2.4);
    }
  }
  function play() {
    const n = notes[step];
    if (n) bell(n, 0.044);
    if (step % 6 === 0) bell([52, 55, 48, 50][step / 6], 0.038);
    step = (step + 1) % notes.length;
  }
  function sound(active) {
    clearInterval(timer);
    if (active) {
      try {
        ctx ??= new AudioContext();
        ctx.resume().catch(() => sound(false));
        play();
        timer = setInterval(play, 480);
      } catch {
        active = false;
      }
    } else ctx?.suspend();
    const closed = !reading;
    music.setAttribute("aria-pressed", closed ? allow : active);
    music.setAttribute("aria-label", closed ? "Música al abrir" : "Música");
    music.querySelector("span").textContent = closed
      ? allow
        ? "Con música"
        : "Sin música"
      : active
        ? "Silenciar"
        : "Activar música";
  }
  music.onclick = () => {
    allow = music.getAttribute("aria-pressed") !== "true";
    sound(allow && reading);
  };
  let reading = false,
    moving = false;
  async function show(open) {
    if (moving || reading === open) return;
    moving = true;
    reading = open;
    step = 0;
    sound(open && allow);
    const cover = el("closed"),
      letter = el("opened");
    const animations = [];
    try {
      cover.hidden = letter.hidden = false;
      cover.inert = letter.inert = true;
      if (!reduce.matches && Element.prototype.animate) {
        const q = (selector) => root.querySelector(selector);
        const env = q(".env").getBoundingClientRect(),
          page = q("article").getBoundingClientRect();
        const y = env.top + env.height / 2 - page.top - page.height / 2;
        const scale =
          Math.min(env.width / page.width, env.height / page.height) * 0.9;
        const lift = Math.max(
          0,
          Math.min(
            page.top - q("header").getBoundingClientRect().bottom - 18,
            page.height * 0.46,
          ),
        );
        const spread = Math.min(1, innerWidth / (2.17 * env.width));
        const unfolded = "scale(" + spread + ")";
        const fold = "cubic-bezier(.4,0,.2,1)";
        function animate(
          selector,
          frames,
          delay,
          duration,
          easing = "ease-in-out",
        ) {
          animations.push(
            q(selector).animate(frames, {
              delay,
              duration,
              easing,
              fill: "both",
              direction: open ? "normal" : "reverse",
            }),
          );
        }
        for (const selector of ["h1", ".from", "#open .hint"]) {
          animate(
            selector,
            [{ opacity: 1 }, { opacity: 0 }],
            open ? 0 : 1580,
            260,
          );
        }
        animate(
          ".seal",
          [
            { transform: "translate(-50%,-50%) rotate(-6deg)", opacity: 1 },
            {
              transform: "translate(-50%,-190%) scale(.5) rotate(354deg)",
              opacity: 0,
            },
          ],
          open ? 0 : 1480,
          420,
        );
        for (const [selector, turn] of [
          [".lid", "rotateX(180deg)"],
          [".left", "rotateY(180deg)"],
          [".right", "rotateY(-180deg)"],
        ]) {
          const top = selector === ".lid";
          animate(
            selector,
            [{ transform: "none" }, { transform: turn }],
            open ? (top ? 0 : 300) : top ? 1200 : 900,
            700,
            fold,
          );
        }
        animate(
          ".env",
          [
            { opacity: 1, transform: "none" },
            { opacity: 1, transform: unfolded, offset: 0.44 },
            { opacity: 1, transform: unfolded, offset: 0.65 },
            {
              opacity: 0,
              transform: "translateY(18%) scale(" + spread * 0.9 + ")",
            },
          ],
          open ? 0 : 450,
          1450,
          "linear",
        );
        const tucked = {
          transform: "translateY(" + y + "px) scale(" + scale + ")",
          opacity: 0,
        };
        const raised = {
          transform: "translateY(-" + lift + "px) scale(1.04)",
          opacity: 1,
        };
        const flat = { transform: "none", opacity: 1 };
        // El papel alcanza el punto más alto al 40 % de la apertura y al 60 % del cierre.
        const travel = open ? 1700 : 1200;
        animations.push(
          q("article").animate(
            open
              ? [
                  { ...tucked, easing: "cubic-bezier(.18,.89,.32,1)" },
                  {
                    ...raised,
                    offset: 0.4,
                    easing: "cubic-bezier(.18,.89,.32,1.28)",
                  },
                  flat,
                ]
              : [
                  { ...flat, easing: "ease-in-out" },
                  { ...raised, offset: 0.6, easing: "ease-in" },
                  tucked,
                ],
            { delay: open ? 700 : 0, duration: travel, fill: "both" },
          ),
        );
        animate(
          ".letter-actions",
          [{ opacity: 0 }, { opacity: 1 }],
          open ? 2100 : 0,
          260,
        );
        // Algunos navegadores pausan las animaciones si la pestaña deja de estar visible.
        const limit = AbortSignal.timeout(open ? 2900 : 2400);
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((resolve) =>
            limit.addEventListener("abort", resolve, { once: true }),
          ),
        ]);
      }
    } finally {
      cover.hidden = cover.inert = open;
      letter.hidden = letter.inert = !open;
      animations.forEach((a) => a.cancel());
      moving = false;
      el(open ? "close" : "open").focus({ preventScroll: true });
    }
  }
  el("open").onclick = () => show(true);
  el("close").onclick = () => show(false);

  sound(false);
  return () => {
    clearInterval(timer);
    ctx?.close();
    music.onclick = el("open").onclick = el("close").onclick = null;
  };
}
