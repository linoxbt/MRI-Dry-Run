// T1 and T5 proofs: read a live session saved by the G1 recorder (npx electron-vite dev -- --recorder).
// Usage: node scripts/read-session.mjs evidence/sessions/<file>.json           T1: samples a second
//        node scripts/read-session.mjs evidence/sessions/<file>.json --delay   T5: chest-to-screen delay
// T1 counts chest samples in the first 60 s of the session. T5 is the median, over every packet the
// SDK delivered, of the time it arrived minus the time of the newest sample in it.
// A made-up session or a phone-video replay is not live use, so it cannot prove either row.
import { readFileSync } from 'node:fs';
const [file, flag] = process.argv.slice(2);
if (!file) {
  console.error('Usage: node scripts/read-session.mjs <session.json> [--delay]');
  process.exit(2);
}
const s = JSON.parse(readFileSync(file, 'utf8'));
const stop = (why) => {
  console.log(`RESULT: ${why}`);
  process.exit(1);
};
console.log(`session: ${file}`);
console.log(`recorded: ${s.recordedAt}, who: ${s.who}, sdk: ${s.sdk}`);
if (s.madeUp) stop('made-up session, not live use');
if (s.source) stop(`not live use: ${s.source}`);
const median = (a) => {
  const b = [...a].sort((x, y) => x - y);
  return b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2;
};

if (flag === '--delay') {
  const d = (s.packets ?? []).filter((p) => Number.isFinite(p.lastSampleAt)).map((p) => p.arrivedAt - p.lastSampleAt);
  if (!d.length) stop('no packets with samples in this session');
  const m = median(d);
  const p90 = [...d].sort((a, b) => a - b)[Math.floor(d.length * 0.9)];
  console.log(`packets: ${d.length}`);
  console.log(`delay: median ${m.toFixed(3)} s, 90th percentile ${p90.toFixed(3)} s`);
  console.log(`RESULT: median delay ${m.toFixed(2)} s over ${d.length} packets`);
  process.exit(m < 1 ? 0 : 1);
}

const chest = s.chest ?? [];
if (chest.length < 2) stop('no chest samples in this session');
const t0 = chest[0][0];
const span = chest.at(-1)[0] - t0;
if (span < 60) stop(`only ${span.toFixed(1)} s of chest samples, 60 s needed`);
const first = chest.filter(([t]) => t - t0 < 60).length;
const rate = first / 60;
// The slowest single second inside those 60 s, so a long gap cannot hide in the average.
const perSecond = new Array(60).fill(0);
for (const [t] of chest) if (t - t0 < 60) perSecond[Math.floor(t - t0)]++;
console.log(`chest samples in the first 60 s: ${first}`);
console.log(`slowest second: ${Math.min(...perSecond)} samples, fastest: ${Math.max(...perSecond)}`);
console.log(`RESULT: ${rate.toFixed(1)} chest samples a second over the first 60 s`);
process.exit(rate >= 25 ? 0 : 1);
