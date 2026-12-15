import { Rider, neutral } from "./sim";
import { Vector3 } from "three";
import { T } from "./tuning";
function check(ok: boolean, msg: string) {
  if (!ok) throw Error(msg);
  console.log("ok", msg);
}
function run(r: Rider, n: number, a: Partial<ReturnType<typeof neutral>> = {}) {
  while (n--) r.step({ ...neutral(), ...a });
  return r;
}
let r = run(new Rider(), 180);
check(r.v.length() > 10, "downhill");
check(run(r, 90, { stance: -1 }).v.length() < 7, "stop");
function slide(edge: number) {
  let r = run(new Rider(), 80);
  r.v.x = 4;
  return Math.abs(run(r, 50, { edge }).slip);
}
check(slide(0.8) < slide(0), "edge grip");
function pop(n: number) {
  let r = run(new Rider(), n);
  run(r, 80, { pop: 1, twist: 0.4 });
  run(r, 1);
  return r;
}
check(Math.abs(pop(220).v.y - pop(330).v.y) > 0.5, "lip timing");
let a = pop(210),
  b = pop(210);
run(a, 30);
run(b, 30, { tuck: 1 });
check(b.w.length() / b.inertia() > a.w.length() / a.inertia(), "tuck");
for (let miss of [false, true]) {
  let r = new Rider(3);
  if (miss) r.p.x += 3;
  let hit = false;
  for (let j = 0; j < 450; j++) {
    r.step(neutral());
    hit ||= r.state === "rail";
  }
  check(hit !== miss, miss ? "rail miss" : "rail slide");
}
for (let side of [false, true]) {
  let r = new Rider();
  r.p.y += 1;
  r.q.multiply(
    r.q
      .clone()
      .setFromAxisAngle(new Vector3(0, 1, 0), side ? Math.PI / 2 : Math.PI),
  );
  run(r, 90);
  check(
    side ? r.state === "fall" : r.note === "Switch",
    side ? "side crash" : "switch",
  );
}
function frames(hz: number) {
  let r = new Rider(),
    acc = 0;
  for (let j = 0; j < hz * 6; j++) {
    acc += 1 / hz;
    while (acc >= T.dt - 1e-10) {
      r.step(neutral());
      acc -= T.dt;
    }
  }
  return r.p;
}
check(frames(30).distanceTo(frames(144)) < 0.001, "frame independence");
for (let i of [0, 2, 3])
  check(run(new Rider(i), 4600).p.z < -480, "finish " + i);
