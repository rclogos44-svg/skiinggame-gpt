import {
  Group,
  Vector3 as V,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Vector2,
} from "three";
import { scene, part } from "./world";
import { height, clamp } from "./park";
import { Rider } from "./sim";
export const root = new Group();
const torso = new Group(),
  head = new Group(),
  up = new V(0, 1, 0);
scene.add(root);
root.add(torso);
torso.add(head);
const black = 0x10131a,
  graphite = 0x20242c,
  trim = 0x444c54,
  orange = 0xff642e;
// Tailored cross sections, gathered cuffs and oblique wrinkles
function shell(parent: Group, radii: number[], color: number) {
  let geo = new LatheGeometry(
    radii.map((r, i) => new Vector2(r, i / (radii.length - 1))),
    20,
  );
  let pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let y = pos.getY(i),
      a = Math.atan2(pos.getX(i), pos.getZ(i));
    pos.setY(i, y + 0.021 * Math.sin(y * Math.PI) * Math.sin(a * 2 + y * 12));
  }
  geo.computeVertexNormals();
  let mesh = new Mesh(
    geo,
    new MeshStandardMaterial({ color, roughness: 0.86 }),
  );
  parent.add(mesh);
  return mesh;
}
const jacket = shell(
  torso,
  [0, 0.97, 1, 0.94, 1, 0.98, 0.96, 0.99, 1, 0.97, 0.79, 0.5, 0],
  black,
);
jacket.scale.set(0.247, 0.68, 0.183);
jacket.position.y = -0.19;
part(torso, graphite, 0, 0.396, 0.095, 0.46, 0.245, 0.29, true);
part(torso, trim, 0, 0.13, -0.181, 0.009, 0.49, 0.009);
part(torso, graphite, 0, -0.118, 0, 0.498, 0.059, 0.361, true);
part(torso, 0x929ca5, 0, 0.244, 0.175, 0.079, 0.013, 0.009);
head.position.set(0, 0.568, -0.04);
part(head, black, 0, -0.072, 0, 0.246, 0.321, 0.24, true);
let helmet = part(head, 0x181c26, 0, 0.053, 0, 0.308, 0.299, 0.33, true);
helmet.material.roughness = 0.36;
part(head, graphite, 0, 0.056, -0.12, 0.3, 0.044, 0.18, true);
part(head, trim, 0, 0.005, 0, 0.321, 0.059, 0.341, true);
part(head, black, 0, -0.016, -0.111, 0.31, 0.143, 0.15, true);
let lens = part(head, 0xf58335, 0, -0.012, -0.133, 0.292, 0.115, 0.13, true);
lens.material.roughness = 0.11;
lens.material.metalness = 0.32;
for (let s of [-1, 1]) {
  part(head, black, 0.12 * s, -0.04, 0.01, 0.065, 0.154, 0.107, true);
  part(head, 0x06080b, 0.065 * s, 0.185, 0.018, 0.022, 0.012, 0.08, true);
  part(head, orange, s * 0.155, 0.008, 0.012, 0.012, 0.024, 0.045);
}
function sleeve(radius: number, color: number) {
  let mesh = shell(
    root,
    [0, 0.75, 0.93, 1, 0.96, 1, 0.96, 0.98, 0.93, 0.96, 0.81, 0.67, 0],
    color,
  );
  return (a: V, b: V) => {
    let axis = b.clone().sub(a),
      length = axis.length();
    axis.normalize();
    mesh.position.copy(a).addScaledVector(axis, -0.066);
    mesh.scale.set(radius, length + 0.132, radius * 0.96);
    mesh.quaternion.setFromUnitVectors(up, axis);
  };
}
// Bend a two-link chain in the plane defined by its pole vector.
function joint(a: V, b: V, pole: V, len: number) {
  let axis = b.clone().sub(a),
    dist = axis.length();
  axis.normalize();
  return a
    .clone()
    .lerp(b, 0.5)
    .addScaledVector(
      pole.projectOnPlane(axis).normalize(),
      Math.sqrt(Math.max(0.002, len * len - dist * dist * 0.25)),
    );
}
const limbs = [-1, 1].map((s, i) => {
  let ski = new Group();
  root.add(ski);
  part(ski, black, 0, 0.044, 0, 0.132, 0.061, 0.392);
  part(ski, graphite, 0, 0.112, -0.04, 0.15, 0.153, 0.329, true);
  part(ski, black, 0, 0.185, 0.022, 0.163, 0.254, 0.18, true);
  for (let t of [-1, 1]) {
    part(ski, orange, 0, 0.076, t * 0.179, 0.128, 0.076, 0.059);
    part(ski, trim, 0, 0.2 + t * 0.041, 0.012, 0.164, 0.024, 0.186, true);
  }
  let segments = Array.from({ length: 12 }, (_, j) =>
    part(
      ski,
      j === 0 || j === 11 ? orange : 0x167589,
      0,
      0,
      0,
      0.112 + 0.025 * Math.abs(j / 5.5 - 1),
      0.023,
      0.163,
    ),
  );
  let thigh = sleeve(0.124, black),
    shin = sleeve(0.117, graphite),
    upper = sleeve(0.087, black),
    lower = sleeve(0.081, graphite);
  let glove = part(root, black, 0, 0, 0, 0.125, 0.164, 0.141, true),
    pole = new Group();
  root.add(pole);
  part(pole, trim, 0, -0.53, 0, 0.014, 1.14, 0.014);
  part(pole, black, 0, 0, 0, 0.033, 0.205, 0.033);
  part(pole, black, 0, -1, 0, 0.089, 0.018, 0.089, true);
  return (r: Rider, c: number, air: number, edge: number) => {
    let a = r.pose,
      g = Math.max(0, s * a.grab) * air,
      sk = r.skis[i];
    ski.position.set(s * 0.21, -0.923 + air * (0.13 * c + 0.29 * g), 0.08 * g);
    ski.rotation.set(
      0.27 * g,
      -air * 0.54 * (a.edge - a.twist),
      -0.3 * edge * (1 - air),
    );
    if (r.state === "snow") {
      let at = ski.position
        .clone()
        .applyQuaternion(root.quaternion)
        .add(root.position);
      ski.position.y += clamp(
        (height(at.x, -at.z) + 0.014 - at.y) /
          Math.max(0.6, up.clone().applyQuaternion(root.quaternion).y),
        0.17,
      );
    }
    segments.forEach((m, j) => {
      let t = j / 5.5 - 1;
      m.position.z = t * 0.836;
      m.position.y = sk.bend * t * t + 0.112 * t ** 10;
      m.rotation.x = -Math.atan((2 * sk.bend * t + 1.12 * t ** 9) / 0.836);
    });
    ski.updateMatrix();
    let ankle = new V(0, 0.18, 0.023).applyMatrix4(ski.matrix);
    let hip = torso.position.clone().add(new V(s * 0.111, 0, 0));
    let knee = joint(hip, ankle, new V(0.3 * edge + s * 0.06, 0, -1), 0.438);
    thigh(hip, knee);
    shin(knee, ankle);
    let shoulder = new V(s * 0.197, 0.341, 0)
      .applyQuaternion(torso.quaternion)
      .add(torso.position);
    let palm = new V(
      s * (0.47 + 0.19 * air),
      0.024 - c * 0.22 - s * edge * 0.14,
      -0.29 + 0.14 * s * edge + 0.19 * air,
    );
    palm.lerp(
      new V(0, 0.045, -0.27 - 0.12 * a.stance).applyMatrix4(ski.matrix),
      g,
    );
    palm.sub(shoulder).clampLength(0, 0.738).add(shoulder);
    let elbow = joint(shoulder, palm, new V(s * 0.69, -0.45, 0.94), 0.374);
    upper(shoulder, elbow);
    lower(elbow, palm);
    glove.position.copy(palm);
    pole.position.copy(palm);
    pole.quaternion.setFromUnitVectors(
      up,
      new V(-s * 0.22, 0.74 - 0.64 * g, -0.88).normalize(),
    );
  };
});
let compression = 0,
  velocity = 0,
  air = 0,
  edge = 0;
export function pose(r: Rider, dt: number) {
  let a = r.pose;
  let target = Math.max(
    r.charge,
    0.76 * a.tuck,
    Math.abs(a.grab) * air,
    Math.min(0.9, Math.max(0, r.load - 10) / 68),
  );
  for (let i = 0; i < 5; i++) {
    velocity += (((target - compression) * 310 - velocity * 28) * dt) / 5;
    compression += (velocity * dt) / 5;
  }
  let c = clamp(compression),
    blend = 1 - Math.exp(-dt * 14);
  air += ((r.state === "air" ? 1 : 0) - air) * blend;
  let pressure = (r.skis[0].load - r.skis[1].load) / (10 + r.load);
  edge += ((a.edge * 0.8 + pressure * 0.39) * (1 - air) - edge) * blend;
  torso.position.set(0.215 * edge, -0.036 - 0.281 * c, 0.095 + 0.15 * c);
  torso.rotation.set(
    -0.27 - 0.67 * c - 0.37 * a.lean,
    -0.69 * a.twist + 0.38 * edge,
    -0.27 * edge - 0.27 * r.balance,
  );
  head.rotation.set(
    0.19 + 0.59 * c + 0.2 * a.lean,
    0.29 * a.twist - 0.45 * edge,
    0.15 * edge,
  );
  limbs.forEach((fn) => fn(r, c, air, edge));
}
