import { describe, it, expect } from 'vitest';
import { N, ScanEngine, phantom, pictureScore } from '../src/core/engine';
import { CFG, HoldTracker, ReadGuard, learnBreath, verdict, type Sample } from '../src/core/trace';
import { synth } from './synth';
const clean = phantom(),
  T = CFG.holdSeconds;
export function run(tr: Sample[], size: number, settleFix = true) {
  const e = new ScanEngine(clean);
  e.begin();
  const h = new HoldTracker(size);
  const t0 = tr[0]!.t;
  let ref = tr[0]!.v;
  for (const s of tr) {
    const px = settleFix ? h.push(s) : ((s.v - ref) / size) * CFG.pxPerBreath;
    while (e.linesDone < N && (e.linesDone / N) * T <= s.t - t0) e.addLine(px);
  }
  return e;
}
const score = (tr: Sample[], fix = true) => {
  const e = run(tr, 1, fix);
  expect(e.linesDone).toBe(N);
  return pictureScore(e.picture(), clean);
};
describe('scan engine', () => {
  it('returns the clean picture when nothing moves', () => {
    const e = new ScanEngine(clean);
    for (let i = 0; i < N; i++) e.addLine(0);
    expect(pictureScore(e.picture(), clean)).toBeGreaterThan(0.999);
  });
  it('holding in a different position is still sharp', () => {
    const e = new ScanEngine(clean);
    for (let i = 0; i < N; i++) e.addLine(5);
    expect(pictureScore(e.picture(5), clean)).toBeGreaterThan(0.999);
  });
  it('a full hold beats a broken hold, which beats breathing', () => {
    const a = score(synth({ secs: T })),
      full = score(synth({ secs: T, breatheFrom: 99 })),
      mid = score(synth({ secs: T, breatheFrom: 9 }));
    expect(verdict(full)).toBe('sharp');
    expect(mid).toBeLessThan(full);
    expect(verdict(a)).toBe('ruined');
  });
  it('breaking at 7 s ruins it, breaking at 12 s only blurs it', () => {
    expect(verdict(score(synth({ secs: T, breatheFrom: 7 })))).toBe('ruined');
    expect(verdict(score(synth({ secs: T, breatheFrom: 12 })))).toBe('some blur');
  });
  it('camera noise at 10% of a breath still reads as a sharp hold', () => {
    expect(verdict(score(synth({ secs: T, breatheFrom: 99, noise: 0.1 })))).toBe('sharp');
  });
  it('same trace, same picture', () => {
    const t = synth({ secs: T });
    expect(run(t, 1).picture()).toEqual(run(t, 1).picture());
  });
});
describe('trace', () => {
  it('learns breath size within 10%', () => {
    const r = learnBreath(synth({ secs: 30, size: 2.4 }));
    expect(Math.abs(r.size - 2.4) / 2.4).toBeLessThan(0.1);
    expect(r.breaths).toBeGreaterThanOrEqual(CFG.minBreaths);
  });
  it('settling after the last breath does not ruin a full hold', () => {
    const tr = synth({ secs: T, breatheFrom: 99, settle: 0.5 });
    expect(score(tr)).toBeGreaterThan(score(tr, false));
    expect(verdict(score(tr))).toBe('sharp');
  });
  it('a flat line gives no breath size', () => {
    expect(learnBreath(synth({ secs: 30, size: 0 })).size).toBe(0);
  });
  it('noise is not a breath', () => {
    expect(learnBreath(synth({ secs: 45, size: 0.05, noise: 3 })).size).toBe(0);
  });
  it('refuses to run uncalibrated', () => {
    expect(() => new HoldTracker(0)).toThrow();
  });
});
describe('read guard', () => {
  it('reports a gap as a gap', () => {
    const g = new ReadGuard();
    g.sample(10);
    expect(g.check(11, false)).toBeNull();
    expect(g.check(11.6, false)).toBe('gap');
  });
  it('reports a bad view only after 1.5 s', () => {
    const g = new ReadGuard();
    g.sample(10);
    g.validation(false, 10);
    g.sample(11);
    expect(g.check(11, false)).toBeNull();
    g.sample(11.6);
    expect(g.check(11.6, false)).toBe('validation');
  });
  it('reports talking', () => {
    expect(new ReadGuard().check(0, true)).toBe('talking');
  });
});
