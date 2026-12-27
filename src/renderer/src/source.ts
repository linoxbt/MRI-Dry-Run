// Where breathing comes from: the live SDK, or a real recorded session replayed in real time.
// Both report samples on the same clock: seconds, like Date.now() / 1000.
import type { Sample } from "../../core/trace";
import { createSignal } from "./signal";

export interface Feed {
  chest(s: Sample): void;
  belly(s: Sample): void;
  view(ok: boolean, code: number, hint: string): void;
  talking(on: boolean): void;
  status(s: number): void;
  stream(s: MediaStream): void;
  error(code: number, message: string): void;
}

export interface Source {
  readonly recorded: boolean;
  start(): Promise<void>;
  stop(): void;
}

export const now = () => Date.now() / 1000;

export class LiveSource implements Source {
  readonly recorded = false;
  private sdk: ReturnType<typeof createSignal> | null = null;
  constructor(
    private readonly apiKey: string,
    private readonly f: Feed,
  ) {}
  async start() {
    this.sdk = createSignal(this.apiKey, {
      chest: this.f.chest,
      belly: this.f.belly,
      rate: () => {},
      talking: this.f.talking,
      view: this.f.view,
      status: this.f.status,
      stream: this.f.stream,
      error: (code, message) => this.f.error(code, message),
    });
    await this.sdk.start();
  }
  stop() {
    void this.sdk?.stop();
  }
}

export interface RecordedTry {
  label: string;
  kind: "breathing" | "hold";
  from: number;
  to: number;
}
export interface Recording {
  from: string;
  who: string;
  recordedAt: string;
  source: string;
  metrics: string;
  settleIn: { from: number; to: number };
  tries: RecordedTry[];
  chest: [number, number][];
  belly: [number, number][];
  view: [number, number][];
}

/** Replays a recording from a chosen moment, in real time. Samples keep their spacing; only the clock moves. */
export class RecordedSource implements Source {
  readonly recorded = true;
  private timer = 0;
  private wall = 0;
  private at = 0;
  private i = { chest: 0, belly: 0, view: 0 };
  constructor(
    readonly rec: Recording,
    private readonly f: Feed,
  ) {}
  async start() {
    this.f.status(3);
  }
  /** Play from recording time `from`. Returns the wall-clock time that recording time maps to. */
  play(from: number): number {
    this.pause();
    this.wall = now();
    this.at = from;
    const first = (a: [number, number][]) => a.findIndex(([t]) => t >= from);
    this.i = {
      chest: first(this.rec.chest),
      belly: first(this.rec.belly),
      view: first(this.rec.view),
    };
    this.timer = window.setInterval(() => this.tick(), 20);
    return this.wall;
  }
  pause() {
    clearInterval(this.timer);
  }
  stop() {
    this.pause();
    this.f.status(1);
  }
  private tick() {
    const cut = this.at + (now() - this.wall);
    const map = (t: number) => this.wall + (t - this.at);
    const run = (
      name: "chest" | "belly" | "view",
      emit: (t: number, v: number) => void,
    ) => {
      const a = this.rec[name];
      let k = this.i[name];
      if (k < 0) return;
      while (k < a.length && a[k]![0] <= cut) {
        emit(map(a[k]![0]), a[k]![1]);
        k++;
      }
      this.i[name] = k;
    };
    run("chest", (t, v) => this.f.chest({ t, v }));
    run("belly", (t, v) => this.f.belly({ t, v }));
    run("view", (_t, code) => this.f.view(code === 0, code, ""));
  }
}
