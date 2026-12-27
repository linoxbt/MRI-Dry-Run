import type { Sample } from '../src/core/trace';
/** Synthetic 30 Hz trace. Not SDK data. size = normal breath peak-to-trough. */
export function synth(o: {
  secs: number;
  hz?: number;
  size?: number;
  period?: number;
  breatheFrom?: number;
  settle?: number;
  tau?: number;
  noise?: number;
  leak?: number;
  seed?: number;
  t0?: number;
}): Sample[] {
  const {
    secs,
    hz = 30,
    size = 1,
    period = 4,
    breatheFrom = 0,
    settle = 0,
    tau = 2,
    noise = 0.02,
    leak = 0,
    seed = 1,
    t0 = 1000,
  } = o;
  let s = seed * 7919;
  const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647 - 0.5;
  return Array.from({ length: Math.round(secs * hz) }, (_, i) => {
    const t = i / hz,
      b =
        t >= breatheFrom
          ? (size / 2) * (1 - Math.cos((2 * Math.PI * (t - breatheFrom)) / period))
          : 0;
    return {
      t: t0 + t,
      v:
        b +
        settle * size * Math.exp(-t / tau) +
        leak * size * (t / secs) +
        noise * size * rnd() * 2,
    };
  });
}
