import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import poses from "../../assets/nado.json";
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
  let update = () => {};
  const scroll = () => {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
  };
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
      const joints = Object.entries(poses).map(([name, pose]) => {
        const node = model.getObjectByName(name)!;
        return {
          node,
          base: node.quaternion.clone(),
          goal: new T.Quaternion().fromArray(pose.rotation),
        };
      });
      const root = model.getObjectByName("PenguinRoot")!,
        start = root.position.clone(),
        end = new T.Vector3().fromArray(poses.PenguinRoot.translation);
      let size = 0;
      update = () => {
        const h = host.parentElement!.getBoundingClientRect();
        if (h.bottom <= 0 || h.top >= innerHeight) return;
        const t = T.MathUtils.smoothstep(-h.top / h.height, 0.01, 0.5);
        if (size !== host.clientWidth) {
          size = host.clientWidth;
          const px = Math.min(1200, size * devicePixelRatio);
          r.setSize(px, px, false);
        }
        for (const j of joints)
          j.node.quaternion.slerpQuaternions(j.base, j.goal, t);
        root.position.lerpVectors(start, end, t);
        hat.visible = t < 0.15;
        hat.scale.setScalar(Math.max(0, 1 - t / 0.15));
        host.style.transform =
          "translate(" +
          -t * 24 +
          "%," +
          t * 20 +
          "%) scale(" +
          (1 - 0.32 * t) +
          ")";
        r.render(scene, c);
        host.classList.add("rendered");
      };
      host.appendChild(r.domElement);
      window.addEventListener("scroll", scroll, { passive: true });
      window.addEventListener("resize", scroll);
      update();
    },
    undefined,
    () => r.dispose(),
  );
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    window.removeEventListener("scroll", scroll);
    window.removeEventListener("resize", scroll);
    host.classList.remove("rendered");
    host.style.transform = "";
    r.domElement.remove();
    release(scene);
    r.dispose();
  };
}
