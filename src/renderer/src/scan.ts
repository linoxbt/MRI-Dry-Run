// One practice scan: samples in, lines collected on the sample clock, picture out (spec section 6).
import { N, ScanEngine, pictureScore } from "../../core/engine";
import {
  CFG,
  HoldTracker,
  ReadGuard,
  verdict,
  type Sample,
  type Unreadable,
  type Verdict,
} from "../../core/trace";

export interface TryResult {
  verdict: Verdict;
  score: number;
  holdSeconds: number;
  heldSeconds: number;
  picture: Float32Array;
  recorded: string | null; // which recorded try, or null when live
  samples: Sample[]; // the breathing line used during the scan
}

const BREATH_PX = CFG.pxPerBreath / 2; // half a normal breath counts as "you breathed"

export class ScanRun {
  private readonly tracker: HoldTracker;
  readonly guard = new ReadGuard();
  private px = 0;
  private firstBreath = NaN;
  readonly samples: Sample[] = [];
  constructor(
    private readonly engine: ScanEngine,
    breathSize: number,
    readonly holdSeconds: number,
    readonly t0: number,
    viewOk = true,
  ) {
    this.tracker = new HoldTracker(breathSize);
    engine.begin();
    this.guard.sample(t0); // the 1.5 s silence rule counts from the start of the scan
    this.guard.validation(viewOk, t0); // a view that is already bad counts from the start too
  }
  /**
   * Feed one sample of the chosen breathing line. Lines are collected when a sample at or past
   * their time arrives. The silence rule uses `arrivedAt`, the wall clock when it came in:
   * a sample is captured a little before it arrives, and that delay alone is not silence.
   */
  sample(s: Sample, arrivedAt: number) {
    if (this.done) return;
    this.guard.sample(arrivedAt);
    if (s.t < this.t0) return;
    this.samples.push(s);
    this.px = this.tracker.push(s);
    if (Math.abs(this.px) > BREATH_PX && Number.isNaN(this.firstBreath))
      this.firstBreath = s.t - this.t0;
    while (
      this.engine.linesDone < N &&
      this.t0 + (this.engine.linesDone / N) * this.holdSeconds <= s.t
    )
      this.engine.addLine(this.px);
  }
  get done() {
    return this.engine.linesDone >= N;
  }
  get breathing() {
    return Math.abs(this.px) > BREATH_PX;
  }
  get linesDone() {
    return this.engine.linesDone;
  }
  check(t: number, talking: boolean): Unreadable | null {
    return this.guard.check(t, talking);
  }
  picture() {
    return this.engine.picture(this.px);
  }
  result(clean: Float32Array, recorded: string | null): TryResult {
    const picture = this.engine.picture(this.px);
    const score = pictureScore(picture, clean);
    const held = Number.isNaN(this.firstBreath)
      ? this.holdSeconds
      : Math.floor(this.firstBreath);
    return {
      verdict: verdict(score),
      score,
      holdSeconds: this.holdSeconds,
      heldSeconds: held,
      picture,
      recorded,
      samples: this.samples,
    };
  }
}
