import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

export function mount(host: HTMLElement) {
  const r = new T.WebGLRenderer({ alpha: true, antialias: true });
  const scene = new T.Scene(),
    c = new T.OrthographicCamera(-0.76, 0.76, 0.76, -0.76, 0.01, 20);
  c.position.set(1.6, 1.2, 4);
  c.lookAt(0, 0.69, 0);
  const light = new T.DirectionalLight(0xfff4dc, 2.15);
  light.position.set(-3, 5, 4);
  const back = new T.DirectionalLight(0xb6eaff, 2);
  back.position.set(3, 2, -2);
  scene.add(new T.HemisphereLight(0xffffff, 0xffe6de, 1.65), light, back);
  let disposed = false,
    frame = 0;
  const release = (obj: T.Object3D) =>
    obj.traverse((n) => {
      if (n instanceof T.Mesh) {
        n.geometry.dispose();
        [n.material].flat().forEach((m) => m.dispose());
      }
    });
  let observer: IntersectionObserver | undefined;
  let visible = false;
  let last = 0;
  let elapsed = 0;
  let dance: (time: number) => void;
  function tick(now: number) {
    if (now - last >= 32) {
      if (last) elapsed += Math.min(now - last, 75) / 1000;
      last = now;
      dance(elapsed);
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (visible && !document.hidden && !disposed)
      frame = requestAnimationFrame(tick);
  }
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(
    "/assets/models/optimized/pinguino-navidad.glb",
    ({ scene: model }) => {
      if (disposed) {
        release(model);
        return;
      }
      scene.add(model);
      for (const name of ["Gorro", "Borde", "Pompón"])
        model.getObjectByName(name)?.removeFromParent();
      const head = model.getObjectByName("Head")!;
      const hat = new T.Group();
      head.add(hat);
      hat.position.set(0.043, 0.337, 0);
      hat.rotation.z = -0.18;
      function piece(g: T.BufferGeometry, color: number, y: number) {
        const m = new T.Mesh(g, new T.MeshStandardMaterial({ color }));
        m.position.y = y;
        hat.add(m);
      }
      piece(new T.ConeGeometry(0.165, 0.31, 64), 0xffbf55, 0.155);
      piece(new T.SphereGeometry(0.036, 32, 20), 0xfff5e3, 0.313);
      for (let i = 0; i < 3; i++)
        piece(
          new T.CylinderGeometry(
            0.165 - (0.06 + i * 0.085) * 0.532,
            0.165 - (0.03 + i * 0.085) * 0.532,
            0.03,
            64,
          ),
          0xfff6df,
          0.045 + i * 0.085,
        );
      const root = model.getObjectByName("PenguinRoot")!;
      const left = model.getObjectByName("LeftFlipper")!;
      const right = model.getObjectByName("RightFlipper")!;
      const feet = [
        model.getObjectByName("LeftFoot")!,
        model.getObjectByName("RightFoot")!,
      ];
      const joints = [root, head, left, right, ...feet];
      const rest = joints.map((node) => node.quaternion.clone());
      const base = root.position.clone();
      let size = 0;
      dance = (time) => {
        if (size !== host.clientWidth) {
          size = host.clientWidth;
          const px = Math.min(1200, size * devicePixelRatio);
          r.setSize(px, px, false);
        }
        const phase = time * Math.PI * 1.6;
        const sway = Math.sin(phase);
        const beat = Math.sin(phase * 2);
        joints.forEach((node, i) => node.quaternion.copy(rest[i]));
        // El peso cambia de una pata a otra mientras la cabeza sigue el ritmo.
        root.position.copy(base);
        root.position.x += 0.028 * sway;
        root.position.y += 0.01 * sway * sway;
        root.rotateZ(-0.083 * sway);
        head.rotateZ(0.058 * Math.sin(phase - 0.6));
        head.rotateY(0.14 * Math.sin(phase - 0.3));
        head.rotateX(0.055 * beat);
        left.rotateZ(-0.36 - 0.32 * sway);
        right.rotateZ(0.36 - 0.32 * sway);
        feet.forEach((foot, i) => {
          foot.rotateZ(0.083 * sway);
          foot.rotateX(-0.15 * Math.max(0, i ? -sway : sway));
        });
        r.render(scene, c);
        host.classList.add("rendered");
      };
      host.appendChild(r.domElement);
      observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio > 0;
        sync();
      });
      observer.observe(host);
      document.addEventListener("visibilitychange", sync);
    },
    undefined,
    () => r.dispose(),
  );
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    observer?.disconnect();
    document.removeEventListener("visibilitychange", sync);
    host.classList.remove("rendered");

    r.domElement.remove();
    release(scene);
    r.dispose();
  };
}
