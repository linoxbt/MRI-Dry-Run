// G1 recorder (spec section 9), opened with --recorder. One bare screen: preview, chest and belly
// lines, SDK status.
// It walks the person through the hold test and saves the raw session for scripts/gate.ts.
import { createSignal } from "./signal";
import type { Sample } from "../../core/trace";

const madeUp = location.hash === "#made-up"; // fake camera: short phases, labelled made-up
const scale = madeUp ? 0.1 : 1;
const now = () => Date.now() / 1000; // same clock as the SDK sample timestamps
const el = (id: string) => document.getElementById(id)!;
const log = (s: string) => {
  el("log").textContent = s + "\n" + el("log").textContent!.slice(0, 2000);
  console.log("[app]", s);
};

interface Span {
  from: number;
  to: number;
}
type Kind = "settleIn" | "breathing" | "cue" | "hold" | "rest";
interface Phase {
  kind: Kind;
  secs: number;
  say: string;
  voice?: string;
}

// Section 9, step 3 and 4: 45 s of normal breathing, then three rounds of
// 16 s breathing, breathe in, breathe out, 16 s hold, 45 s rest. No rest after the last hold.
const phases: Phase[] = [
  {
    kind: "settleIn",
    secs: 45,
    say: "Breathe normally. Do not talk.",
    voice: "Breathe normally.",
  },
];
for (let i = 0; i < 3; i++) {
  phases.push(
    {
      kind: "breathing",
      secs: 16,
      say: `Round ${i + 1} of 3. Breathe normally.`,
    },
    { kind: "cue", secs: 2.5, say: "Breathe in.", voice: "Breathe in." },
    { kind: "cue", secs: 2.5, say: "Breathe out.", voice: "Breathe out." },
    { kind: "hold", secs: 16, say: "Hold. Stay still.", voice: "Hold." },
  );
  if (i < 2)
    phases.push({
      kind: "rest",
      secs: 45,
      say: "Rest. Breathe normally.",
      voice: "Breathe normally.",
    });
}

const chest: [number, number][] = [];
const belly: [number, number][] = [];
const packets: { arrivedAt: number; lastSampleAt: number }[] = [];
const events: { t: number; kind: string; code: number }[] = [];
const spans = {
  settleIn: { from: 0, to: 0 } as Span,
  breathing: [] as Span[],
  holds: [] as Span[],
};
let duplicates = 0;
let recording = false;
let started = false;
let stopped = false;
let status = 0;
let pending: { arrivedAt: number; lastSampleAt: number } | null = null;

// Packets only exist inside one metrics callback, so close each one in a microtask.
const note = (t: number) => {
  if (!pending) {
    const p = { arrivedAt: now(), lastSampleAt: -Infinity };
    pending = p;
    queueMicrotask(() => {
      packets.push(p);
      pending = null;
    });
  }
  pending.lastSampleAt = Math.max(pending.lastSampleAt, t);
};
// Keep a sample only if it is newer than the last one, in case a packet repeats history.
const keep = (line: [number, number][], s: Sample) => {
  const last = line.at(-1);
  if (last && s.t <= last[0]) {
    duplicates++;
    return;
  }
  line.push([s.t, s.v]);
};
const live = { chest: [] as Sample[], belly: [] as Sample[] };
const onSample = (name: "chest" | "belly") => (s: Sample) => {
  live[name].push(s);
  while (live[name].length && s.t - live[name][0]!.t > 20) live[name].shift();
  if (!recording) return;
  keep(name === "chest" ? chest : belly, s);
  note(s.t);
};

const say = (text: string, voice?: string) => {
  el("say").textContent = text;
  if (voice && "speechSynthesis" in window)
    speechSynthesis.speak(new SpeechSynthesisUtterance(voice));
};
const event = (kind: string, code: number) => {
  if (recording) events.push({ t: now(), kind, code });
};

const showStatus = (hint = "") => {
  const rate = live.chest.filter(
    (s) => s.t > (live.chest.at(-1)?.t ?? 0) - 1,
  ).length;
  el("status").textContent =
    `SmartSpectra 3.5.0 / status ${status}${status === 3 ? " running" : ""} / ` +
    `${rate} samples a second${hint ? " / " + hint : ""}${madeUp ? " / MADE-UP TEST, FAKE CAMERA" : ""}`;
};

const draw = () => {
  const c = el("lines") as HTMLCanvasElement;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, c.width, c.height);
  const lines: [Sample[], string, number][] = [
    [live.chest, "#3FE0C5", 0],
    [live.belly, "#FFC857", c.height / 2],
  ];
  for (const [line, colour, y0] of lines) {
    if (line.length < 2) continue;
    const t1 = line.at(-1)!.t;
    const vs = line.map((s) => s.v);
    const lo = Math.min(...vs);
    const span = Math.max(...vs) - lo || 1;
    g.strokeStyle = colour;
    g.lineWidth = 2;
    g.beginPath();
    line.forEach((s, i) => {
      const x = c.width - ((t1 - s.t) / 20) * c.width;
      const y = y0 + 10 + (1 - (s.v - lo) / span) * (c.height / 2 - 20);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.stroke();
  }
  requestAnimationFrame(draw);
};
requestAnimationFrame(draw);

const save = async () => {
  recording = false;
  const session = {
    sdk: "3.5.0",
    recordedAt: new Date().toISOString(),
    who: madeUp ? "fake camera" : "Lino",
    madeUp,
    stoppedEarly: stopped,
    duplicates,
    settleIn: spans.settleIn,
    breathing: spans.breathing,
    holds: spans.holds,
    chest,
    belly,
    packets,
    events,
  };
  const file = await window.dryrun!.saveSession(JSON.stringify(session), madeUp);
  say(
    stopped
      ? "Stopped. What was recorded is saved."
      : "Done. Breathe normally.",
  );
  el("clock").textContent = "";
  log(`saved ${file}: ${chest.length} chest and ${belly.length} belly samples`);
  log(`next: npm run evidence -- T2 "npx tsx scripts/gate.ts ${file}"`);
};

const run = async () => {
  if (started || status !== 3) return;
  started = true;
  recording = true;
  log("test started");
  for (const p of phases) {
    if (stopped) break;
    say(p.say, p.voice);
    const from = now();
    const end = from + p.secs * scale;
    while (now() < end && !stopped) {
      el("clock").textContent = `${Math.ceil(end - now())} s`;
      await new Promise((r) => setTimeout(r, 100));
    }
    const span = { from, to: now() };
    if (p.kind === "settleIn") spans.settleIn = span;
    if (p.kind === "breathing") spans.breathing.push(span);
    if (p.kind === "hold") spans.holds.push(span);
  }
  await save();
};

addEventListener("keydown", (e) => {
  if (e.code === "Space") void run();
  if (e.code === "Escape" && recording) stopped = true;
});

const key = await window.dryrun!.apiKey();
log("key present: " + !!key);
const sdk = createSignal(key, {
  chest: onSample("chest"),
  belly: onSample("belly"),
  rate: (r) => event("rate", r.bpm),
  talking: (on) => {
    if (on) {
      event("talking", 1);
      if (recording) log("talking seen at " + now().toFixed(1));
    }
  },
  view: (ok, c, hint) => {
    event("validation", c);
    showStatus(ok ? "view OK" : hint);
  },
  status: (s) => {
    status = s;
    event("status", s);
    log("status " + s);
    showStatus();
    if (s === 3 && !started)
      say(
        madeUp
          ? "Made-up test starting."
          : "Press Space to start the hold test.",
      );
    if (s === 3 && madeUp) void run();
  },
  stream: (s) => {
    (el("cam") as HTMLVideoElement).srcObject = s;
    log("stream");
  },
  error: (c, m, r) => {
    event("error", c);
    log(`error ${c} ${m} retry=${r}`);
  },
});
setInterval(() => showStatus(), 1000);
try {
  await sdk.start();
  log("started");
} catch (e) {
  log(
    "start failed: " +
      (e as Error).message +
      " code=" +
      (e as { code?: unknown }).code,
  );
}
