import { neutral } from "./sim";
let keys = new Set<string>(),
  blocked = false;
export let method = "Keyboard",
  look = 0;
export function clear() {
  keys.clear();
  blocked = true;
  look = 0;
}
export function listen(action: (k: string) => void) {
  window.onkeydown = (e) => {
    if (
      ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
        e.code,
      )
    )
      e.preventDefault();
    keys.add(e.code);
    if (!e.repeat) action(e.code);
  };
  window.onkeyup = (e) => keys.delete(e.code);
  window.onpointermove = (e) => {
    if (e.buttons) look = Math.max(-1, Math.min(1, look - e.movementX * 0.006));
  };
  window.onpointerup = () => (look = 0);
}
let prev = [false, false];
export function read(action: (k: string) => void) {
  let k = (s: string) => Number(keys.has(s)),
    g = Array.from(navigator.getGamepads?.() ?? []).find(Boolean);
  let a = neutral();
  if (g) {
    let axis = (i: number) => (Math.abs(g.axes[i]) > 0.14 ? g.axes[i] : 0),
      b = (i: number) => g.buttons[i]?.value || 0;
    let now = [!!b(9), !!b(3)];
    now.forEach((v, i) => {
      if (v && !prev[i]) action(i ? "KeyR" : "KeyP");
    });
    prev = now;
    if (!b(6) && !b(7)) blocked = false;
    if (!keys.size) {
      method = "Gamepad";
      return {
        edge: axis(0),
        stance: -axis(1),
        twist: axis(2),
        lean: -axis(3),
        grab: b(5) - b(4),
        pop: blocked ? 0 : Math.max(b(6), b(7)),
        tuck: b(0),
      };
    }
  }
  method = "Keyboard";
  return {
    ...a,
    edge: k("KeyD") - k("KeyA"),
    stance: k("KeyW") - k("KeyS"),
    twist: k("ArrowRight") - k("ArrowLeft"),
    lean: k("ArrowUp") - k("ArrowDown"),
    pop: k("Space"),
    grab: k("KeyE") - k("KeyQ"),
    tuck: k("ShiftLeft") || k("ShiftRight"),
  };
}
