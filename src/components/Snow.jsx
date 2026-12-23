"use client";
import { useEffect, useRef } from "react";
export default function Snow() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current,
      pen = canvas.getContext("2d"),
      reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let flakes = [],
      last = 0,
      frame;
    function resize() {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      flakes = Array.from(
        {
          length: Math.round((canvas.clientWidth * canvas.clientHeight) / 4800),
        },
        () => ({
          x: Math.random() * canvas.clientWidth,
          y: Math.random() * canvas.clientHeight,
          r: 0.55 + Math.random() ** 2 * 2.7,
          a: Math.random() * 6,
        }),
      );
      cancelAnimationFrame(frame);
      draw(performance.now());
    }
    function draw(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pen.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      for (const f of flakes) {
        f.y = (f.y + dt * (12 + 10 * f.r)) % canvas.clientHeight;
        f.x =
          (f.x +
            dt * (5 + Math.sin(now / 1500 + f.a) * 9) +
            canvas.clientWidth) %
          canvas.clientWidth;
        pen.fillStyle = "rgba(255,255,255," + (0.32 + 0.14 * f.r) + ")";
        pen.beginPath();
        pen.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        pen.fill();
      }
      if (!reduce.matches) frame = requestAnimationFrame(draw);
    }
    window.addEventListener("resize", resize);
    reduce.addEventListener("change", resize);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) resize();
      else cancelAnimationFrame(frame);
    });
    observer.observe(canvas);
    resize();

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      reduce.removeEventListener("change", resize);
    };
  }, []);
  return <canvas className="snow" ref={ref} aria-hidden="true" />;
}
