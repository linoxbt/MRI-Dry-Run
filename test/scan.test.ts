// Tests for one practice scan (src/renderer/src/scan.ts) and the pieces around it.
// Breathing lines here are made-up, built in the test.
import { describe, it, expect } from 'vitest';
import { N, ScanEngine, phantom } from '../src/core/engine';
import { CFG, type Sample } from '../src/core/trace';
import { ScanRun } from '../src/renderer/src/scan';
import { toSample } from '../src/renderer/src/samples';

const clean = phantom();
const RATE = 30; // samples a second, as the SDK sends them

/** A still chest captured from t0, each sample arriving `delay` seconds after capture. */
function stillFeed(t0: number, seconds: number, delay: number) {
  const out: { s: Sample; at: number }[] = [];
  for (let i = 0; i <= seconds * RATE; i++) {
    const t = t0 + i / RATE;
    out.push({ s: { t, v: 0 }, at: t + delay });
  }
  return out;
}

/** Plays samples into the run in arrival order, checking the read guard every 100 ms. */
function play(run: ScanRun, feed: { s: Sample; at: number }[], until: number) {
  let k = 0;
  for (let clock = run.t0; clock <= until; clock += 0.1) {
    while (k < feed.length && feed[k]!.at <= clock) {
      run.sample(feed[k]!.s, feed[k]!.at);
      k++;
    }
    const bad = run.check(clock, false);
    if (bad) return { bad, at: clock };
    if (run.done) return { bad: null, at: clock };
  }
  return { bad: null, at: until };
}

describe('ScanRun', () => {
  it('collects all lines from a still hold and scores it sharp', () => {
    const run = new ScanRun(new ScanEngine(clean), 1, 10, 100);
    const r = play(run, stillFeed(100, 11, 0.1), 115);
    expect(r.bad).toBeNull();
    expect(run.linesDone).toBe(N);
    expect(run.result(clean, null).verdict).toBe('sharp');
  });

  it('does not call SDK delay silence: samples 2 s late still count as a signal', () => {
    // Before the fix, the guard compared the arrival clock with capture times and ended every try.
    const run = new ScanRun(new ScanEngine(clean), 1, 10, 100);
    const feed = stillFeed(98, 13, 2); // captured from 98 s, each arriving 2 s later
    const r = play(run, feed, 115);
    expect(r.bad).toBeNull();
    expect(run.done).toBe(true);
  });

  it('ends the try when samples stop arriving for more than 1.5 s', () => {
    const run = new ScanRun(new ScanEngine(clean), 1, 10, 100);
    const feed = stillFeed(100, 3, 0.1); // the signal stops after 3 s
    const r = play(run, feed, 110);
    expect(r.bad).toBe('gap');
    expect(r.at).toBeGreaterThan(103 + CFG.gapSeconds - 0.2);
    expect(r.at).toBeLessThan(103 + CFG.gapSeconds + 0.4);
  });

  it('counts a camera view that is already bad from the start of the scan', () => {
    const run = new ScanRun(new ScanEngine(clean), 1, 10, 100, false);
    const r = play(run, stillFeed(100, 11, 0.1), 115);
    expect(r.bad).toBe('validation');
    expect(r.at).toBeLessThan(100 + CFG.gapSeconds + 0.3);
  });

  it('ends the try at once on talking', () => {
    const run = new ScanRun(new ScanEngine(clean), 1, 10, 100);
    expect(run.check(100.1, true)).toBe('talking');
  });

  it('reports a breath during the hold and how long the hold lasted', () => {
    const run = new ScanRun(new ScanEngine(clean), 1, 10, 100);
    // Still for 4 s, then one full breath (size 1) in and out over 4 s, then still again.
    for (let i = 0; i <= 11 * RATE; i++) {
      const t = 100 + i / RATE;
      const x = t - 104;
      const v = x > 0 && x < 4 ? 0.5 * (1 - Math.cos((2 * Math.PI * x) / 4)) : 0;
      run.sample({ t, v }, t + 0.1);
    }
    const res = run.result(clean, null);
    expect(res.heldSeconds).toBeGreaterThanOrEqual(4);
    expect(res.heldSeconds).toBeLessThan(6);
    expect(res.verdict).not.toBe('sharp');
  });
});

describe('toSample', () => {
  it('keeps a complete point and converts microseconds to seconds', () => {
    expect(toSample(1_700_000_000_000_000, 0.25)).toEqual({ t: 1_700_000_000, v: 0.25 });
  });
  // Decoded protobuf gives 0 for a missing time, which is what the SDK sends. A missing value also
  // decodes as 0 and cannot be told from a real 0; undefined and NaN cover other decoders.
  it('drops a point with no time or no value instead of drawing it at 0', () => {
    expect(toSample(undefined, 0.25)).toBeNull();
    expect(toSample(0, 0.25)).toBeNull();
    expect(toSample(1_700_000_000_000_000, undefined)).toBeNull();
    expect(toSample(1_700_000_000_000_000, Number.NaN)).toBeNull();
  });
});

describe('ScanEngine work space', () => {
  it('gives the same picture on every call, and the same as a fresh engine', () => {
    const a = new ScanEngine(clean);
    a.begin();
    for (let i = 0; i < N / 2; i++) a.addLine(i % 7);
    const first = a.picture(3);
    const second = a.picture(3);
    expect(second).not.toBe(first); // results keep their pictures, so each call returns its own
    expect(Array.from(second)).toEqual(Array.from(first));
    const b = new ScanEngine(clean);
    b.begin();
    for (let i = 0; i < N / 2; i++) b.addLine(i % 7);
    expect(Array.from(b.picture(3))).toEqual(Array.from(first));
  });
});
