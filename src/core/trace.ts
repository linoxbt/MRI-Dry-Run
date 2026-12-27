// Breathing trace: learn normal breath size, remove settling, decide when we cannot read the person.
export interface Sample {
  t: number;
  v: number;
} // t in seconds (SDK timestamp / 1e6), v = raw trace value

export const CFG = {
  holdSeconds: 15, // one practice hold
  pxPerBreath: 8, // one normal breath moves the picture 8 px (illustrative, stated in the UI)
  settleSeconds: 8, // reference may follow slow settling for this long, then it freezes
  refWindow: 1.5, // seconds in the trailing median used as the reference while settling
  smoothSeconds: 0.5, // moving average; bodies move smoothly, camera noise does not
  gapSeconds: 1.5, // longest silence or bad validation code we tolerate
  minBreaths: 4, // breaths needed before we trust the learned size
  sharpAt: 0.8, // picture score at or above this = sharp
  ruinedBelow: 0.55, // picture score below this = ruined; between the two = some blur
} as const;

export type Verdict = 'sharp' | 'some blur' | 'ruined';
export const verdict = (score: number): Verdict =>
  score >= CFG.sharpAt ? 'sharp' : score < CFG.ruinedBelow ? 'ruined' : 'some blur';

const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y),
    m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** Median peak-to-trough size and breath count. Turning points must differ by 30% of the 5-95% spread. */
export function learnBreath(w: Sample[]): { size: number; breaths: number } {
  if (w.length < 30) return { size: 0, breaths: 0 };
  const s = w.map((x) => x.v).sort((a, b) => a - b);
  const spread = s[Math.floor(s.length * 0.95)]! - s[Math.floor(s.length * 0.05)]!,
    need = spread * 0.3;
  if (!(spread > 0)) return { size: 0, breaths: 0 };
  const turns: number[] = [];
  let hi = w[0]!.v,
    lo = w[0]!.v,
    dir = 0;
  for (const { v } of w) {
    if (v > hi) hi = v;
    if (v < lo) lo = v;
    if (dir >= 0 && hi - v > need) {
      turns.push(hi);
      dir = -1;
      lo = v;
    } else if (dir <= 0 && v - lo > need) {
      turns.push(lo);
      dir = 1;
      hi = v;
    }
  }
  const sizes: number[] = [];
  for (let i = 1; i < turns.length; i++) sizes.push(Math.abs(turns[i]! - turns[i - 1]!));
  const breaths = Math.floor(sizes.length / 2),
    minutes = (w.at(-1)!.t - w[0]!.t) / 60;
  if (breaths / minutes > 40) return { size: 0, breaths: 0 }; // faster than the SDK's stated range: this is noise
  return { size: sizes.length ? median(sizes) : 0, breaths };
}

/** Turns raw samples during a hold into a body shift in pixels. */
export class HoldTracker {
  private recent: Sample[] = [];
  private buf: Sample[] = [];
  private ref = NaN;
  private t0 = NaN;
  constructor(private readonly breathSize: number) {
    if (!(breathSize > 0)) throw new Error('No breath size: calibrate first');
  }
  push(raw: Sample): number {
    if (Number.isNaN(this.t0)) this.t0 = raw.t;
    this.recent.push(raw);
    while (raw.t - this.recent[0]!.t > CFG.smoothSeconds) this.recent.shift();
    const s = { t: raw.t, v: this.recent.reduce((a, b) => a + b.v, 0) / this.recent.length };
    this.buf.push(s);
    while (this.buf.length && s.t - this.buf[0]!.t > CFG.refWindow) this.buf.shift();
    if (s.t - this.t0 <= CFG.settleSeconds || Number.isNaN(this.ref))
      this.ref = median(this.buf.map((b) => b.v));
    return ((s.v - this.ref) / this.breathSize) * CFG.pxPerBreath;
  }
}

export type Unreadable = 'gap' | 'validation' | 'talking';
/** A gap can end a try. It can never be reported as a breath. */
export class ReadGuard {
  private lastSample = NaN;
  private badSince = NaN;
  sample(t: number) {
    this.lastSample = t;
  }
  validation(ok: boolean, t: number) {
    if (ok) this.badSince = NaN;
    else if (Number.isNaN(this.badSince)) this.badSince = t;
  }
  check(now: number, talking: boolean): Unreadable | null {
    if (talking) return 'talking';
    if (!Number.isNaN(this.badSince) && now - this.badSince > CFG.gapSeconds) return 'validation';
    if (!Number.isNaN(this.lastSample) && now - this.lastSample > CFG.gapSeconds) return 'gap';
    return null;
  }
}
