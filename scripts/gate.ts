// The go or no-go test. Usage: npx tsx scripts/gate.ts evidence/sessions/g1.json
import { readFileSync } from 'node:fs';
import { N, ScanEngine, phantom, pictureScore } from '../src/core/engine';
import { CFG, HoldTracker, learnBreath, verdict, type Sample } from '../src/core/trace';

interface Span {
  from: number;
  to: number;
} // seconds, same clock as the samples
interface Session {
  settleIn: Span;
  breathing: Span[];
  holds: Span[];
  chest: [number, number][];
  belly: [number, number][];
}

const s: Session = JSON.parse(readFileSync(process.argv[2]!, 'utf8'));
const clean = phantom();
const cut = (tr: Sample[], a: Span) => tr.filter((x) => x.t >= a.from && x.t <= a.to);

function score(tr: Sample[], size: number): number {
  const engine = new ScanEngine(clean),
    track = new HoldTracker(size),
    t0 = tr[0]?.t ?? 0;
  for (const x of tr) {
    const px = track.push(x);
    while (engine.linesDone < N && (engine.linesDone / N) * CFG.holdSeconds <= x.t - t0)
      engine.addLine(px);
  }
  return engine.linesDone === N ? pictureScore(engine.picture(), clean) : NaN; // NaN = samples ran out
}

let best = { name: 'none', ok: false, holds: 0, breaths: 0 };
for (const name of ['chest', 'belly'] as const) {
  const tr = s[name].map(([t, v]) => ({ t, v }));
  const { size, breaths } = learnBreath(cut(tr, s.settleIn));
  if (size === 0 || breaths < CFG.minBreaths) {
    console.log(`${name}: no usable breathing (${breaths} breaths found)`);
    continue;
  }
  const h = s.holds.map((a) => score(cut(tr, a), size)),
    b = s.breathing.map((a) => score(cut(tr, a), size));
  console.log(`${name}: breath size ${size.toPrecision(3)} from ${breaths} breaths`);
  h.forEach((v, i) => console.log(`  hold ${i + 1}: ${v.toFixed(2)} ${verdict(v)}`));
  b.forEach((v, i) => console.log(`  breathing ${i + 1}: ${v.toFixed(2)} ${verdict(v)}`));
  const holds = h.filter((v) => v >= CFG.sharpAt).length,
    ruined = b.filter((v) => v < CFG.ruinedBelow).length;
  const ok = h.length >= 3 && b.length >= 3 && holds >= h.length - 1 && ruined === b.length;
  if ((ok && !best.ok) || (ok === best.ok && holds + ruined > best.holds + best.breaths))
    best = { name, ok, holds, breaths: ruined };
}
const holdsText = `${best.holds} of ${s.holds.length} holds sharp`;
const breathsText = `${best.breaths} of ${s.breathing.length} breathing runs ruined`;
console.log(`RESULT: ${best.name}: ${holdsText}, ${breathsText}`);
process.exit(best.ok ? 0 : 1);
