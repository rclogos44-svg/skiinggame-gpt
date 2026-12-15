import type { Rider } from "./sim";
let ctx: AudioContext | undefined,
  muted = false,
  air = 0;
const channels: GainNode[] = [];
function unlock() {
  if (ctx) {
    void ctx.resume();
    return;
  }
  ctx = new AudioContext();
  let buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
    data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  for (let hz of [410, 2400, 950, 5200, 760, 155]) {
    let source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    filter.Q.value = hz === 760 ? 9 : 0.9;
    gain.gain.value = 0;
    channels.push(gain);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(0, channels.length * 0.27);
  }
}
window.addEventListener("keydown", (e) => {
  unlock();
  if (e.code === "KeyM" && !e.repeat) muted = !muted;
});
window.addEventListener("pointerdown", unlock);
export function sound(r: Rider, paused: boolean, dt: number) {
  if (!ctx) return;
  let now = ctx.currentTime,
    speed = Math.min(1, r.v.length() / 21),
    snow = r.state === "snow" ? speed : 0;
  let levels = [
    speed ** 2 * 0.32,
    snow * 0.066,
    snow * Math.abs(r.pose.edge) * 0.23,
    snow * Math.min(0.23, Math.abs(r.slip) * 0.52),
    r.state === "rail" ? speed * 0.59 : 0,
  ];
  channels.forEach(({ gain }, i) => {
    if (paused || muted) gain.setTargetAtTime(0, now, 0.025);
    else if (i < 5) gain.setTargetAtTime(levels[i], now, 0.083);
    else if (air > 0.14 && r.state !== "air") {
      gain.setValueAtTime(Math.min(1.4, air * 0.98), now);
      gain.setTargetAtTime(0, now, 0.086);
    }
  });
  air = r.state === "air" ? air + dt : 0;
}
