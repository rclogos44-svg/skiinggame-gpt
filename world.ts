import * as G from "three";
import { height, normal, rails, deck, jumps } from "./park";
export const scene = new G.Scene(),
  V = G.Vector3;
scene.background = new G.Color(0x95c6e7);
scene.fog = new G.FogExp2(0xc7e0f4, 0.0044);
scene.add(new G.HemisphereLight(0xe4efff, 0x8798b8, 1.65));
let sun = new G.DirectionalLight(0xffefd6, 2.15);
sun.position.set(-70, 90, -35);
scene.add(sun);
const sky = new G.Mesh(
  new G.SphereGeometry(400, 32, 24),
  new G.ShaderMaterial({
    side: G.BackSide,
    depthWrite: false,
    vertexShader:
      "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 dir;void main(){
 vec3 n=normalize(dir);
 vec3 sky=mix(vec3(.72,.85,.99),vec3(.07,.32,.69),smoothstep(-.16,.63,n.y));
 gl_FragColor=vec4(sky+.34*pow(max(0.,dot(n,normalize(vec3(-.68,.47,-.8)))),18.),1.);
 #include <colorspace_fragment>
 }`,
  }),
);
sky.onBeforeRender = (_r, _s, c) => {
  sky.position.copy(c.position);
  sky.updateMatrixWorld();
};
sky.frustumCulled = false;
scene.add(sky);
let pixels = new Uint8Array(256 * 256 * 4);
for (let i = 0; i < pixels.length; i += 4) {
  let a = 233 + Math.random() * 22;
  pixels.set([a, a, a, 255], i);
}
let grain = new G.DataTexture(pixels, 256, 256);
grain.wrapS = grain.wrapT = G.RepeatWrapping;
grain.repeat.set(19, 9);
grain.generateMipmaps = true;
grain.minFilter = G.LinearMipmapLinearFilter;
grain.magFilter = G.LinearFilter;
grain.needsUpdate = true;
let snowMat = new G.MeshStandardMaterial({
  vertexColors: true,
  map: grain,
  roughness: 0.94,
});

const box = new G.BoxGeometry(),
  ball = new G.SphereGeometry(0.5, 12, 9);
export function part(
  parent: G.Object3D,
  color: number,
  x = 0,
  y = 0,
  z = 0,
  w = 1,
  h = 1,
  l = 1,
  round = false,
) {
  let m = new G.Mesh(round ? ball : box, new G.MeshStandardMaterial({ color }));
  m.position.set(x, y, z);
  m.scale.set(w, h, l);
  parent.add(m);
  return m;
}
for (let start = -40; start < 540; start += 40) {
  let geo = new G.PlaneGeometry(88, 40, 176, 120);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -start - 20);
  let pos = geo.attributes.position,
    c = [];
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i),
      d = -pos.getZ(i);
    pos.setY(i, height(x, d));
    let shade =
      1 -
      0.063 * Math.sin(x * 0.23 + d * 0.064) ** 6 -
      0.13 * Math.max(0, (Math.abs(x) - 20) / 20);
    let col = new G.Color(0xeaf4ff).multiplyScalar(shade);
    for (let [a, b, l] of jumps)
      if (
        (Math.abs(d - b) < 0.24 && Math.abs(x - a) < 4) ||
        (Math.abs(Math.abs(x - a) - 4) < 0.21 && d > b - l && d < b)
      )
        col.set(0x399bcc);
    c.push(...col.toArray());
  }
  geo.setAttribute("color", new G.Float32BufferAttribute(c, 3));
  geo.computeVertexNormals();
  scene.add(new G.Mesh(geo, snowMat));
}
let seed = 224;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function ridge(n: number, tree: boolean) {
  let geo = new G.ConeGeometry(1, 1, n, tree ? 3 : 8, true),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let a = (i % (n + 1)) % n,
      y = p.getY(i),
      scale =
        1 +
        0.14 * Math.sin(72 * a + Math.floor(i / (n + 1))) +
        (tree ? 0.14 * Math.cos(54 * y) : 0.17 * Math.cos(a * 3));
    p.setXYZ(
      i,
      p.getX(i) * scale + (tree ? 0 : 0.18 * y),
      y + (tree ? 0.05 : 0.1) * Math.sin(a * 16) * (1 - 2 * y),
      p.getZ(i) * scale,
    );
  }
  geo.computeVertexNormals();
  return geo;
}
const cone = ridge(10, true);
function batch(geo: G.BufferGeometry, color: number, items: number[][]) {
  let m = new G.InstancedMesh(
    geo,
    new G.MeshStandardMaterial({ color, flatShading: true }),
    items.length,
  );
  items.forEach(([x, y, z, w, h, l], i) =>
    m.setMatrixAt(i, new G.Matrix4().makeScale(w, h, l).setPosition(x, y, z)),
  );
  scene.add(m);
  return m;
}
let leaves: number[][] = [],
  snow: number[][] = [],
  stone: number[][] = [],
  peaks: number[][] = [],
  shade: number[][] = [];
for (let i = 0; i < 490; i++) {
  let x = (i % 2 ? 1 : -1) * (30 + rand() * 13),
    d = rand() * 570 - 30,
    y = height(x, d),
    h = 3 + rand() * 8;
  if (i % 6 === 0) {
    stone.push([x, y, -d, 3, h * 0.45, 2]);
    continue;
  }
  for (let j = 0; j < 3; j++) {
    let r = h * (0.23 - 0.045 * j);
    leaves.push([x, y + h * (0.24 + j * 0.235), -d, r, h * 0.54, r]);
    snow.push([
      x,
      y + h * (0.32 + j * 0.235),
      -d,
      r * 0.83,
      h * 0.46,
      r * 0.83,
    ]);
  }
  shade.push([x + 1, y + 0.04, -d, 5, 0.16, 2]);
}
for (let i = 0; i < 100; i++) {
  let d = rand() * 900,
    h = 70 + rand() * 115;
  peaks.push([
    (i % 2 ? 1 : -1) * (d > 570 ? rand() * 180 : 115 + rand() * 75),
    -d * 0.2 - 12,
    -d,
    80,
    h,
    78,
  ]);
}
batch(cone, 0x214455, leaves);
batch(cone, 0xdcefff, snow);
batch(new G.DodecahedronGeometry(), 0x586678, stone);
batch(ridge(24, false), 0xaac3df, peaks);
batch(ball, 0x96aece, shade);
for (let r of rails) {
  let [x, d, len, s, w] = r;
  for (let k of [0, 1]) {
    let m = part(
      scene,
      k ? 0x273f51 : 0xf46223,
      x,
      deck(r, d + len / 2) - (k ? 0.04 : 0.18),
      -d - len / 2,
      w,
      k ? 0.09 : 0.22,
      len * Math.hypot(1, s),
    );
    m.rotation.x = -Math.atan(s);
    m.material.metalness = 0.36;
    m.material.roughness = 0.27;
  }
  for (let j = 1; j < len; j += 3) {
    let y = deck(r, d + j),
      b = height(x, d + j);
    part(scene, 0x263747, x, (y + b) / 2, -d - j, 0.16, y - b, 0.16);
  }
}
for (let d of [0, 66, 180, 365, 480])
  for (let x of [-1, 1]) {
    let a = x * (d === 480 ? 8 : 6),
      y = height(a, d);
    part(scene, 0x173149, a, y + 1.6, -d, 0.09, 3.2, 0.09);
    part(scene, 0xff5929, a + x * 0.5, y + 2.45, -d, 1, 1.5, 0.07);
  }
part(scene, 0x173149, 0, height(0, 480) + 3, -480, 16, 0.65, 0.18);
export const shadow = part(scene, 0x355979, 0, 0, 0, 1, 0.04, 2, true);
shadow.material.transparent = true;
shadow.material.opacity = 0.28;
let tracks = batch(
    box,
    0xaac5df,
    Array.from({ length: 900 }, () => [0, 0, 0, 0, 0, 0]),
  ),
  cursor = 0;
const previous = new Map<number, G.Vector3>(),
  stamp = new G.Object3D();
export function trace(p: G.Vector3, sign: number) {
  const next = new V(p.x, height(p.x, -p.z) + 0.013, p.z),
    last = previous.get(sign);
  previous.set(sign, next);
  if (!last || next.distanceTo(last) > 2.3) return;
  const m = stamp;
  m.position.lerpVectors(last, next, 0.5);
  m.quaternion.setFromUnitVectors(
    new V(0, 0, -1),
    last.clone().sub(next).normalize(),
  );
  m.scale.set(0.078, 0.009, last.distanceTo(next) + 0.028);
  m.updateMatrix();
  tracks.setMatrixAt(cursor++ % 900, m.matrix);
  tracks.instanceMatrix.needsUpdate = true;
  tracks.frustumCulled = false;
}
