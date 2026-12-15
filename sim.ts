import { Vector3 as V, Quaternion as Q } from "three";
import { height, normal, rails, deck, clamp, spots } from "./park";
import { T } from "./tuning";
const up = new V(0, 1, 0),
  dt = T.dt;
export const neutral = () => ({
  edge: 0,
  stance: 0,
  twist: 0,
  lean: 0,
  pop: 0,
  tuck: 0,
  grab: 0,
});
export class Rider {
  p = new V();
  v = new V(0, 0, -9);
  q = new Q();
  w = new V();
  n = up.clone();
  pose = neutral();
  state = "snow";
  charge = 0;
  air = 0;
  lock = 0;
  load = 0;
  slip = 0;
  timer = 0;
  note = "";
  balance = 0;
  turn = 0;
  rate = 0;
  skis = [-1, 1].map((sign) => ({
    sign,
    load: 0,
    bend: 0,
    speed: 0,
    point: new V(),
  }));
  constructor(index = 0) {
    let [x, d] = spots[index];
    this.p.set(x, height(x, d) + 0.929, -d);
    this.q.setFromUnitVectors(up, normal(x, d));
    this.v.y = -1.8;
  }
  tell(s: string) {
    this.note = s;
    this.timer = 1.2;
  }
  crash() {
    this.state = "fall";
    this.tell("Wipeout  /  R to reset");
  }
  step(input: ReturnType<typeof neutral>) {
    let { p, v, q, w, pose: a } = this,
      d = -p.z;
    this.timer -= dt;
    this.lock -= dt;
    if (this.state === "fall") {
      v.multiplyScalar(0.978);
      p.addScaledVector(v, dt);
      p.y = height(p.x, -p.z) + 0.3;
      q.multiply(
        new Q().setFromAxisAngle(
          new V(1, 0, 0),
          Math.max(0, this.timer - 0.7) * dt * 11,
        ),
      );
      return;
    }
    for (let k of Object.keys(a) as (keyof typeof a)[])
      a[k] += clamp(input[k] - a[k], 0.6) * T.joint * dt;
    let forward = new V(0, 0, -1).applyQuaternion(q),
      right = new V(1, 0, 0).applyQuaternion(q),
      base = up.clone().applyQuaternion(q);
    let n = new V(),
      load = 0,
      rail: number[] | undefined,
      impact = 0;
    let powder = Math.abs(p.x) > 20;
    for (let ski of this.skis) {
      ski.load = 0;
      ski.point.copy(p).addScaledVector(right, ski.sign * 0.21);
      ski.point.y -= 0.94;
      for (let t of [-0.79, 0, 0.79]) {
        let pt = ski.point.clone().addScaledVector(forward, t),
          h = height(pt.x, -pt.z),
          N = normal(pt.x, -pt.z);
        let depth = h - pt.y;
        if (depth >= 0 && this.lock <= 0) {
          let hit = -v.dot(N);
          impact = Math.max(impact, hit);
          let f =
            (Math.max(
              0,
              T.spring * depth * (powder ? 0.72 : 1) + T.damping * hit,
            ) *
              (1 - 0.32 * ski.sign * a.edge) *
              (1 + 0.34 * t * a.stance)) /
            6;
          ski.load += f;
          load += f;
          n.addScaledVector(N, f);
        }
        for (let r of rails) {
          let gap = pt.y - deck(r, -pt.z);
          if (
            this.lock <= 0 &&
            -pt.z >= r[1] &&
            -pt.z <= r[1] + r[2] &&
            Math.abs(pt.x - r[0]) < r[4] / 2 + 0.08 &&
            gap < 0.07 &&
            gap > -0.32 &&
            v.z < -1 &&
            v.y - v.z * r[3] < 0.8 &&
            Math.abs(v.x) < 5
          )
            rail = r;
        }
      }
      ski.speed +=
        dt *
        (T.flex * (Math.min(0.085, ski.load * 0.002) - ski.bend) -
          T.flexDamp * ski.speed);
      ski.bend += dt * ski.speed;
    }
    v.y -= T.gravity * dt;
    this.load = load;
    let was = this.state;
    if (rail) {
      let h = deck(rail, d) + 0.94;
      if (Math.abs(p.y - h) < 0.52) {
        this.state = "rail";
        this.n.set(0, 1, -rail[3]).normalize();
        v.x *= 0.85;
        v.z += (dt * (0.26 - 9.81 * rail[3])) / (1 + rail[3] ** 2);
        v.y = v.z * rail[3] + (h - p.y) * 14;
        this.balance += dt * (a.lean * 0.3 + a.edge + a.twist * 0.6);
        if (Math.abs(this.balance) > 0.68 || base.y < 0.56) return this.crash();
        q.multiply(new Q().setFromAxisAngle(up, -a.edge * dt * 2.4));
        if (was !== "rail") this.tell("Slide");
      } else rail = undefined;
    }
    if (!rail && load > 0) {
      this.n.copy(n.normalize());
      this.balance *= 0.93;
      let f = forward.projectOnPlane(n).normalize(),
        s = f.clone().cross(n),
        side = v.dot(s),
        long = v.dot(f),
        edge = a.edge;
      this.slip = Math.atan2(side, Math.abs(long) + 0.01);
      if (was === "air" && this.air > 0.11) {
        let risk = Math.hypot(
          Math.acos(clamp(base.dot(n))) / T.tilt,
          Math.abs(this.slip) / T.side,
          impact / (T.impact - 2 * a.tuck),
        );
        if (risk > 1.16) return this.crash();
        this.tell(
          risk > 0.74 ? "Heavy landing" : long < 0 ? "Switch" : "Clean landing",
        );
        this.balance = risk * 0.3;
      }
      this.state = "snow";
      let force = Math.min(220, load),
        brake = Math.max(0, -a.stance),
        grip =
          force *
          (0.23 + T.grip * Math.abs(edge) + brake * 0.8) *
          (powder ? 0.64 : 1) *
          (1 - Math.abs(this.balance));
      let curve = (edge * long * long) / T.radius;
      let lateral = clamp(curve - side * (2 + 12 * Math.abs(edge)), grip);
      v.addScaledVector(n, dt * force)
        .addScaledVector(s, dt * lateral)
        .addScaledVector(
          f,
          -dt *
            clamp(
              long * 3,
              force * (T.slide + brake * 0.88 + (powder ? 0.09 : 0)),
            ),
        );
      this.rate +=
        (clamp((edge * Math.abs(long)) / T.radius, 1.45) - this.rate) * dt * 9;
      let target = new Q().setFromUnitVectors(base, n).multiply(q);
      let diff = target.multiply(q.clone().invert());
      let correction = new V(diff.x, diff.y, diff.z)
        .multiplyScalar(Math.sign(diff.w) * 34)
        .clampLength(0, 5);
      w.lerp(correction.addScaledVector(n, -this.rate), dt * 18);
    } else if (!rail) {
      this.state = "air";
      if (this.air < T.grace && this.air + dt >= T.grace && this.lock <= 0)
        this.launch();
    }
    if (this.state !== "air") {
      this.air = 0;
      this.turn = 0;
      this.charge = input.pop
        ? Math.max(this.charge, Math.min(input.pop, this.charge + dt * 1.8))
        : this.charge;
    }
    if (!input.pop && this.charge > 0) {
      if (this.air < T.grace && this.lock <= 0) {
        v.addScaledVector(
          this.n.clone().lerp(base, 0.17).normalize(),
          T.pop * Math.sqrt(this.charge),
        );
        this.launch();
        this.state = "air";
        this.lock = 0.11;
      }
      this.charge = 0;
    }
    if (this.state === "air") {
      this.air += dt;
      w.addScaledVector(
        new V(-a.lean, -a.twist, -a.edge * 0.4).applyQuaternion(q),
        T.assist * dt,
      );
      this.turn += (w.y * dt) / this.inertia();
    }
    let angle = (w.length() * dt) / this.inertia();
    if (angle)
      q.premultiply(
        new Q().setFromAxisAngle(w.clone().normalize(), angle),
      ).normalize();
    v.multiplyScalar(1 - T.drag * (1 - 0.32 * a.tuck) * v.length() * dt);
    p.addScaledVector(v, dt);
    if (p.y < height(p.x, -p.z) + 0.32) this.crash();
  }
  inertia() {
    return this.state === "air"
      ? 1 -
          (1 - T.tuckInertia) *
            Math.max(this.pose.tuck, Math.abs(this.pose.grab) * 0.68)
      : 1;
  }
  launch() {
    let a = this.pose;
    this.w
      .multiplyScalar(0.32)
      .add(
        new V(
          -a.lean * T.flip,
          -T.spin * (a.twist - 0.32 * a.edge) * (0.72 + 0.28 * this.charge),
          -a.edge * Math.abs(a.lean) * 2,
        ).applyQuaternion(this.q),
      );
  }
}
