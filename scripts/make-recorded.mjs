// Builds the recorded session that judges can play without a key, from a real G1 session file.
// Usage: node scripts/make-recorded.mjs evidence/sessions/<file>.json
// Keeps only what the app replays: the settle-in, every breathing run and hold, with 6 s of lead-in
// for the spoken command, and the SDK's view checks. Nothing is picked or smoothed.
import { readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";

const file = process.argv[2];
const s = JSON.parse(readFileSync(file, "utf8"));
const tries = [
  ...s.breathing.map((a, i) => ({
    label: `Breathing run ${i + 1}`,
    kind: "breathing",
    ...a,
  })),
  ...s.holds.map((a, i) => ({ label: `Hold ${i + 1}`, kind: "hold", ...a })),
];
const windows = [
  { from: s.settleIn.from, to: s.settleIn.to + 25 },
  ...tries.map((a) => ({ from: a.from - 6, to: a.to + 3 })),
];
const keep = (t) => windows.some((w) => t >= w.from && t <= w.to);
const r = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
const out = {
  from: basename(file),
  who: s.who,
  recordedAt: s.recordedAt,
  source: s.source,
  metrics: s.metrics,
  settleIn: s.settleIn,
  tries,
  chest: s.chest.filter(([t]) => keep(t)).map(([t, v]) => [r(t, 3), r(v, 3)]),
  belly: s.belly.filter(([t]) => keep(t)).map(([t, v]) => [r(t, 3), r(v, 3)]),
  view: s.events
    .filter((e) => e.kind === "validation" && keep(e.t))
    .map((e) => [r(e.t, 3), e.code]),
};
writeFileSync(
  "src/renderer/src/recorded/session.json",
  JSON.stringify(out) + "\n",
);
console.log(
  `${out.chest.length} chest, ${out.belly.length} belly, ${out.view.length} view checks, ${tries.length} tries from ${out.from}`,
);
