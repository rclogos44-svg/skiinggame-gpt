import { sound } from "./audio";
import * as G from "three";
import { scene, shadow, trace, V } from "./world";
import { height, normal } from "./park";
import { pose, root } from "./model";
import { Rider } from "./sim";
import { read, listen, clear, look, method } from "./input";
import { T } from "./tuning";
const renderer = new G.WebGLRenderer({ antialias: true }),
  cam = new G.PerspectiveCamera(62, 1, 0.08, 475);
document.body.append(renderer.domElement);
let quality = 1,
  r = new Rider(),
  spot = 0,
  paused = true,
  acc = 0,
  last = 0;
const panel = document.querySelector("article")!,
  debug = document.querySelector("pre")!,
  speed = document.querySelector("strong")!,
  info = document.querySelector("aside")!,
  line = document.querySelector("footer small")!,
  msg = document.querySelector("output")!;
function size() {
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, [0.75, 1.25, 1.75][quality]),
  );
  renderer.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
size();
window.onresize = size;
let old = r.p.clone(),
  rot = r.q.clone();
function reset(i: number) {
  spot = i;
  r = new Rider(i);
  old.copy(r.p);
  rot.copy(r.q);
  cam.position.copy(r.p).add(new V(0, 2.2, 5));
  clear();
  acc = 0;
}
function pause(v: boolean) {
  paused = v;
  panel.hidden = !v;
  clear();
  acc = 0;
}
function action(k: string) {
  if (["KeyP", "Enter", "KeyH", "Escape"].includes(k)) pause(!paused);
  if (k === "KeyR" || /^Digit[1-6]$/.test(k)) {
    reset(k === "KeyR" ? spot : +k.slice(-1) - 1);
    pause(false);
  }
  if (k === "KeyG") {
    quality = (quality + 1) % 3;
    size();
  }
  if (k === "KeyF") debug.hidden = !debug.hidden;
}
reset(0);
listen(action);
document.querySelector("button")!.onclick = () => pause(false);
window.onblur = () => pause(true);
document.onvisibilitychange = () => {
  if (document.hidden) pause(true);
  last = 0;
};
let trail = new V(),
  motion = new Float32Array(360),
  dust = new Float32Array(360),
  cursor = 0;
const geo = new G.BufferGeometry();
geo.setAttribute("position", new G.BufferAttribute(dust, 3));
const spray = new G.Points(
  geo,
  new G.PointsMaterial({ size: 0.044, color: 0xffffff }),
);
scene.add(spray);
spray.frustumCulled = false;
function frame(time: number) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.085, (time - last) / 1000);
  last = time;
  let input = read(action);
  if (!paused) {
    acc += dt;
    for (let i = 0; acc >= T.dt && i < 11; i++) {
      old.copy(r.p);
      rot.copy(r.q);
      r.step(input);
      acc -= T.dt;
      if (Math.abs(r.p.x) > 34 || r.p.z > 14 || r.p.z < -495) {
        reset(r.p.z < -495 ? 0 : spot);
        break;
      }
      if (-r.p.z >= 375) spot = 5;
      else if (-r.p.z > 72 && spot === 0) spot = 1;
    }
    root.position.lerpVectors(old, r.p, acc / T.dt);
    root.quaternion.slerpQuaternions(rot, r.q, acc / T.dt);
    pose(r, dt);
    for (let i = 1; i < dust.length; i += 3) {
      motion[i] -= dt * 9.81;
      for (let j = i - 1; j <= i + 1; j++) dust[j] += motion[j] * dt;
    }
    if (r.state === "snow" && trail.distanceTo(r.p) > 0.19) {
      trail.copy(r.p);
      for (let s of r.skis)
        if (s.load) {
          trace(s.point, s.sign);
          for (
            let j = 0;
            j <
            Math.min(
              6,
              Math.floor(
                Math.abs(r.slip) * r.v.length() * s.load * 0.6 + r.load * 0.017,
              ),
            );
            j++
          ) {
            motion.set(
              [
                s.sign * (0.45 + Math.random() * 2) + r.v.x * 0.22,
                0.4 +
                  Math.random() *
                    Math.min(3, Math.abs(r.slip) * 6 + s.load * 0.035),
                1 + Math.random(),
              ],
              cursor,
            );
            dust.set(
              [
                s.point.x + s.sign * Math.random() * 0.47,
                s.point.y + Math.random() * 0.55,
                s.point.z + Math.random(),
              ],
              cursor,
            );
            cursor = (cursor + 3) % dust.length;
          }
        }
    }
    geo.attributes.position.needsUpdate = true;
  }
  sound(r, paused, dt);
  let p = root.position,
    d = -p.z,
    h = height(p.x, d);
  shadow.position.set(p.x, h + 0.035, p.z);
  shadow.material.opacity = 0.32 * Math.max(0, 1 - (p.y - h - 0.9) * 0.29);
  shadow.quaternion.setFromUnitVectors(new V(0, 1, 0), normal(p.x, d));
  let dir = new V(r.v.x, 0, Math.min(-4, r.v.z))
    .normalize()
    .applyAxisAngle(new V(0, 1, 0), look);
  let dest = p.clone().addScaledVector(dir, -3.3 - r.v.length() * 0.071);
  dest.y += 1.72 + 0.018 * r.v.length();
  if (!paused) {
    cam.fov +=
      (54 + Math.min(11, r.v.length() * 0.43) - cam.fov) *
      (1 - Math.exp(-dt * 4));
    cam.updateProjectionMatrix();
  }
  cam.position.lerp(dest, 1 - Math.exp(-dt * 8));
  cam.position.y = Math.max(
    cam.position.y,
    height(cam.position.x, -cam.position.z) + 1.3,
  );
  for (let t of [0.3, 0.55, 0.8]) {
    let sample = p.clone().lerp(cam.position, t);
    cam.position.y +=
      Math.max(0, height(sample.x, -sample.z) + 0.34 - sample.y) / t;
  }
  cam.lookAt(
    p
      .clone()
      .addScaledVector(dir, 2)
      .add(new V(0, -0.32, 0)),
  );
  speed.textContent = String(Math.round(r.v.length() * 3.6));
  line.textContent = method + "  /  " + r.state.toUpperCase();
  info.textContent =
    ["Low", "Medium", "High"][quality] + "　·　M  Sound　 H  Controls";
  msg.textContent =
    d > 480
      ? "Finish  /  1 to replay"
      : r.state === "fall" || r.timer > 0
        ? r.note
        : r.state === "air" && r.air > 0.1
          ? (Math.abs(r.pose.grab) > 0.45 ? "Grab  " : "") +
            Math.round(Math.abs(r.turn) * 57.3) +
            "°"
          : r.charge > 0.1
            ? "Pop " + Math.round(r.charge * 100) + "%"
            : "";
  if (!debug.hidden)
    debug.textContent = [
      "Normal " + r.n.toArray().map((x) => x.toFixed(2)),
      "Slip " +
        (57 * r.slip).toFixed(1) +
        "°   Edge " +
        (50 * r.pose.edge).toFixed(1) +
        "°",
      "Load " +
        (r.load / 9.81).toFixed(2) +
        " g   ω " +
        (r.w.length() / r.inertia()).toFixed(1) +
        " rad/s",
    ].join("\n");
  renderer.render(scene, cam);
}
requestAnimationFrame(frame);
