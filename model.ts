import { Group, Vector3 as V } from "three";
import { scene, part } from "./world";
import { Rider } from "./sim";
export const root = new Group(),
  body = new Group();
scene.add(root);
root.add(body);
const ink = 0x10151d,
  cloth = 0x1c2029,
  orange = 0xff5925;
part(body, ink, 0, 0.26, 0, 0.55, 0.7, 0.4, true);
part(body, cloth, 0, 0.23, 0, 0.46, 0.54, 0.33);
part(body, ink, 0, 0.49, 0.08, 0.5, 0.26, 0.42, true);
part(body, ink, 0, 0.72, -0.045, 0.35, 0.38, 0.37, true);
part(body, orange, 0, 0.73, -0.15, 0.36, 0.14, 0.25, true);
part(body, 0x637489, 0, 0.76, 0.115, 0.18, 0.032, 0.024);
part(body, orange, 0, 0.34, 0.17, 0.13, 0.035, 0.015);
function rod(width: number, color: number) {
  let m = part(root, color);
  return (a: V, b: V) => {
    m.position.lerpVectors(a, b, 0.5);
    m.scale.set(width, a.distanceTo(b) + 0.035, width);
    m.quaternion.setFromUnitVectors(
      new V(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
  };
}
const limbs = [-1, 1].map((s) => {
  let ski = new Group();
  root.add(ski);
  let boot = part(ski, 0x313d49, 0, 0.12, 0, 0.15, 0.21, 0.32);
  part(ski, orange, 0, 0.1, 0.17, 0.135, 0.14, 0.07);
  let segments = Array.from({ length: 8 }, (_, i) =>
    part(
      ski,
      i === 0 || i === 7 ? orange : 0x126678,
      0,
      0,
      0,
      0.125,
      0.036,
      0.237,
    ),
  );
  let thigh = rod(0.205, ink),
    shin = rod(0.18, cloth),
    upper = rod(0.145, cloth),
    lower = rod(0.124, ink),
    pole = rod(0.015, 0x556274),
    hand = part(root, ink, 0, 0, 0, 0.145, 0.17, 0.14, true);
  return (r: Rider, c: number) => {
    let a = r.pose,
      g = Math.max(0, s * a.grab),
      lift = g * 0.34;
    ski.position.set(s * 0.21, -0.92 + lift, 0);
    ski.rotation.y = r.state === "air" ? -0.43 * (a.edge - a.twist) : 0;
    ski.rotation.x = lift * 0.67;
    let bend = r.skis[s > 0 ? 1 : 0].bend;
    segments.forEach((m, i) => {
      let t = (i - 3.5) / 3.5;
      m.position.z = t * 0.81;
      m.position.y = (bend + 0.012) * t * t + 0.109 * t ** 10;
      m.rotation.x = -Math.atan(
        (2 * (bend + 0.012) * t + 1.09 * t ** 9) / 0.81,
      );
    });
    let ankle = boot.position
      .clone()
      .applyMatrix4((ski.updateMatrix(), ski.matrix));
    let knee = new V(s * 0.2, -0.39 - c * 0.12 + lift, -0.18 - c * 0.2);
    thigh(body.position.clone().add(new V(s * 0.125, 0, 0)), knee);
    shin(knee, ankle);
    let shoulder = new V(s * 0.24, 0.42, 0)
      .applyQuaternion(body.quaternion)
      .add(body.position);
    let palm = new V(
      s * (0.52 + 0.15 * Math.abs(a.edge)),
      0.02 - c * 0.25,
      -0.21,
    );
    palm.lerp(ski.position.clone().add(new V(0, 0.04, -a.stance * 0.4)), g);
    palm.sub(shoulder).clampLength(0, 0.79).add(shoulder);
    let elbow = shoulder
      .clone()
      .lerp(palm, 0.5)
      .add(new V(s * 0.09, 0, 0.15 * (1 - g)));
    upper(shoulder, elbow);
    lower(elbow, palm);
    hand.position.copy(palm);
    pole(palm, palm.clone().add(new V(0.19 * s, -0.76 + 0.59 * g, 0.94)));
  };
});
export function pose(r: Rider) {
  let a = r.pose,
    c = Math.max(
      r.charge,
      a.tuck,
      Math.abs(a.grab),
      Math.min(0.68, r.load / 150),
    );
  body.position.set(0.135 * a.edge, -0.29 * c, 0.13 * c);
  body.rotation.set(
    -0.24 - 0.65 * c - 0.38 * a.lean,
    -0.78 * a.twist,
    -0.3 * a.edge - 0.38 * r.balance,
  );
  limbs.forEach((fn) => fn(r, c));
}
