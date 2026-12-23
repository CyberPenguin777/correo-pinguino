// Ejecutar con Node y Three.js instalado. El primer argumento es la carpeta de modelos.
const fs = require("node:fs");
const T = require("three");
function read(pose) {
  const file = fs.readFileSync(
    process.argv[2] + "/penguin-polar-pastel-" + pose + ".glb",
  );
  const end = 20 + file.readUInt32LE(12);
  return [
    JSON.parse(file.subarray(20, end).toString()),
    file.subarray(end + 8),
  ];
}
const [g, original] = read("3");
const [swim] = read("swimming");
const pose = {};
for (const node of swim.nodes) {
  const base = g.nodes.find((n) => n.name === node.name);
  for (const key of ["rotation", "translation"]) {
    if (JSON.stringify(base[key]) !== JSON.stringify(node[key]))
      (pose[node.name] ??= {})[key] = node[key];
  }
}
fs.writeFileSync("assets/nado.json", JSON.stringify(pose, null, 2));
let bin = original;
function attr(array, type, target) {
  const view =
    g.bufferViews.push({
      buffer: 0,
      byteOffset: bin.length,
      byteLength: array.byteLength,
      target,
    }) - 1;
  bin = Buffer.concat([
    bin,
    Buffer.from(array.buffer, array.byteOffset, array.byteLength),
    Buffer.alloc(-array.byteLength & 3),
  ]);
  const acc = {
    bufferView: view,
    componentType: array instanceof Float32Array ? 5126 : 5123,
    type,
    count: array.length / (type === "VEC3" ? 3 : 1),
  };
  if (type === "VEC3") {
    const box = new T.Box3().setFromArray(array);
    acc.min = box.min.toArray();
    acc.max = box.max.toArray();
  }
  return g.accessors.push(acc) - 1;
}
function wool(hex) {
  return (
    g.materials.push({
      pbrMetallicRoughness: {
        baseColorFactor: [...new T.Color(hex).toArray(), 1],
        metallicFactor: 0,
        roughnessFactor: 0.94,
      },
      doubleSided: true,
    }) - 1
  );
}
const red = wool("#bd2741"),
  cream = wool("#fff1d6");
function add(parent, name, geo, material, translation) {
  const attributes = {
    POSITION: attr(geo.attributes.position.array, "VEC3", 34962),
    NORMAL: attr(geo.attributes.normal.array, "VEC3", 34962),
  };
  const indices = attr(geo.index.array, "SCALAR", 34963);
  const mesh =
    g.meshes.push({ name, primitives: [{ attributes, indices, material }] }) -
    1;
  g.nodes
    .find((n) => n.name === parent)
    .children.push(g.nodes.push({ name, mesh, translation }) - 1);
}
function ring(parent, name, r, t, y, color, z) {
  add(
    parent,
    name,
    new T.TorusGeometry(r, t, 16, 64).rotateX(Math.PI / 2).scale(1, 1, z),
    color,
    [0, y, 0],
  );
}
const cap = new T.LatheGeometry(
  [
    [0.244, 0.29],
    [0.229, 0.36],
    [0.19, 0.435],
    [0.14, 0.5],
    [0.09, 0.54],
    [0.045, 0.563],
    [0, 0.57],
  ].map((p) => new T.Vector2(...p)),
  64,
);
const pos = cap.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const t = (pos.getY(i) - 0.29) / 0.28;
  pos.setXYZ(
    i,
    pos.getX(i) + 0.244 * t ** 3,
    pos.getY(i) - 0.095 * t ** 5,
    pos.getZ(i) * 0.94,
  );
}
cap.computeVertexNormals();
add("Head", "Gorro", cap, red, [0, 0, 0]);
ring("Head", "Borde", 0.24, 0.044, 0.301, cream, 0.97);
add(
  "Head",
  "Pompón",
  new T.SphereGeometry(0.069, 32, 20),
  cream,
  [0.257, 0.467, 0],
);
g.buffers[0].byteLength = bin.length;
function words(...values) {
  const b = Buffer.alloc(values.length * 4);
  values.forEach((v, i) => b.writeUInt32LE(v, i * 4));
  return b;
}
const json = Buffer.from(JSON.stringify(g));
const padded = Buffer.concat([json, Buffer.alloc(-json.length & 3, 32)]);
fs.writeFileSync(
  "assets/pinguino-navidad.glb",
  Buffer.concat([
    words(
      0x46546c67,
      2,
      28 + padded.length + bin.length,
      padded.length,
      0x4e4f534a,
    ),
    padded,
    words(bin.length, 0x004e4942),
    bin,
  ]),
);
