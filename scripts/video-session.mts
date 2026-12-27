// Turns a phone video of the G1 hold test into a session file for scripts/gate.ts.
// Usage: npx tsx scripts/video-session.mts <video> [--made-up] [--no-talking] [--from <original>]
//
// Why this exists: the builder has no laptop webcam yet. He films the test on a phone while
// docs/g1-cues.html beeps and speaks each step. The beeps are on the video's soundtrack, so
// this script finds them to place the breathing and hold spans, then plays the video through
// the real SmartSpectra SDK with useFile(). Sample times come from the video's own clock.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import {
  SmartSpectraSDK,
  ProcessingStatus,
  MetricType,
  breathingMetrics,
} from '@smartspectra/node-sdk';
import { decodeMetrics } from '@smartspectra/node-sdk/messages';

interface Step {
  t: number;
  kind: string;
  secs: number;
  beep: number;
}
interface Span {
  from: number;
  to: number;
}

const video = process.argv[2];
const madeUp = process.argv.includes('--made-up');
// TALKING needs the expressions model, which needs Vulkan; a cloud container has no GPU driver,
// so the SDK fails with error 8 as soon as it sees a face. --no-talking asks for breathing only.
const noTalking = process.argv.includes('--no-talking');
// --from <file>: the phone's original, when <video> is a re-encode of it (B-frames removed).
const fromIdx = process.argv.indexOf('--from');
const original = fromIdx > 0 ? process.argv[fromIdx + 1] : undefined;
if (!video || !existsSync(video)) {
  console.error('Usage: npx tsx scripts/video-session.mts <video> [--made-up] [--no-talking] [--from <original>]');
  process.exit(2);
}
if (existsSync('.env')) process.loadEnvFile('.env');
const apiKey = process.env.SMARTSPECTRA_API_KEY ?? '';
if (!apiKey) {
  console.error('No SMARTSPECTRA_API_KEY in .env');
  process.exit(2);
}

// One schedule for the page and this script: read it from the page itself.
const page = readFileSync('docs/g1-cues.html', 'utf8');
const block = page.match(/<script type="application\/json" id="schedule">([\s\S]*?)<\/script>/);
const schedule = JSON.parse(block![1]!) as { toneHz: number; steps: Step[] };

const probe = JSON.parse(
  execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', video], {
    encoding: 'utf8',
  }),
) as {
  format: { duration: string };
  streams: { codec_type: string; avg_frame_rate?: string; width?: number; height?: number }[];
};
const v = probe.streams.find((s) => s.codec_type === 'video');
const duration = Number(probe.format.duration);
const [fn, fd] = (v?.avg_frame_rate ?? '0/1').split('/').map(Number);
const fps = fd ? fn! / fd : 0;
console.log(`video: ${basename(video)}, ${duration.toFixed(1)} s, ${fps.toFixed(2)} fps, ${v?.width}x${v?.height}`);

// --- 1. Find the beeps on the soundtrack -------------------------------------------------
const RATE = 8000;
const pcm = spawnSync('ffmpeg', ['-v', 'error', '-i', video, '-vn', '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-'], {
  maxBuffer: 1 << 30,
});
if (pcm.status !== 0 || !pcm.stdout.length) {
  console.error('RESULT: no soundtrack found, so the hold spans cannot be placed');
  process.exit(1);
}
const audio = new Int16Array(pcm.stdout.buffer, pcm.stdout.byteOffset, pcm.stdout.length >> 1);
const WIN = 160; // 20 ms windows
const w = (2 * Math.PI * schedule.toneHz) / RATE;
const frames: { tone: number; ratio: number }[] = [];
for (let i = 0; i + WIN <= audio.length; i += WIN) {
  // Goertzel power at the tone, compared with all the energy in the window.
  let s1 = 0,
    s2 = 0,
    energy = 0;
  for (let j = 0; j < WIN; j++) {
    const x = audio[i + j]! / 32768;
    energy += x * x;
    const s0 = x + 2 * Math.cos(w) * s1 - s2;
    s2 = s1;
    s1 = s0;
  }
  const tone = (s1 * s1 + s2 * s2 - 2 * Math.cos(w) * s1 * s2) / (WIN / 2);
  frames.push({ tone, ratio: energy > 0 ? tone / energy : 0 });
}
const loud = [...frames.map((f) => f.tone)].sort((a, b) => a - b);
const floor = loud[Math.floor(loud.length * 0.99)]! * 0.05;
const blobs: { at: number; secs: number }[] = [];
let run = 0;
frames.forEach((f, i) => {
  const on = f.tone > floor && f.ratio > 0.5;
  if (on) run++;
  if ((!on || i === frames.length - 1) && run) {
    if (run >= 5) blobs.push({ at: ((i - run) * WIN) / RATE, secs: (run * WIN) / RATE });
    run = 0;
  }
});
// Phones can drop quiet beeps, including the long start beep. Every beep comes from one audio
// clock, so try each tone against each step as the anchor and keep the offset most beeps agree on.
const match = (z: number) => {
  const d: number[] = [];
  for (const s of schedule.steps) {
    const hit = blobs.find((b) => Math.abs(b.at - (z + s.t)) < 0.4);
    if (hit) d.push(hit.at - s.t);
  }
  return d.sort((a, b) => a - b);
};
// Rounds repeat every 82 s, so a recording that lost its early beeps can fit two offsets
// equally well. The whole protocol was filmed, so only offsets that keep it inside the video count.
const scheduleEnd = schedule.steps.at(-1)!.t + schedule.steps.at(-1)!.secs;
let diffs: number[] = [];
for (const b of blobs)
  for (const s of schedule.steps) {
    const z = b.at - s.t;
    if (z < -0.5 || z + scheduleEnd > duration + 1) continue;
    const d = match(z);
    const spreadOf = (x: number[]) => x.at(-1)! - x[0]!;
    if (d.length > diffs.length || (d.length === diffs.length && d.length && spreadOf(d) < spreadOf(diffs)))
      diffs = d;
  }
const zero = diffs[diffs.length >> 1] ?? 0;
const spread = diffs.length ? diffs.at(-1)! - diffs[0]! : 0;
const unmatched = blobs.length - diffs.length;
console.log(
  `beeps: ${diffs.length} of ${schedule.steps.length} found where expected, ${unmatched} other tones, ` +
    `schedule starts at ${zero.toFixed(2)} s, spread ${spread.toFixed(2)} s`,
);
// Six beeps cover at least two different steps' gaps, which pins the schedule to one offset.
if (diffs.length < 6 || spread > 0.3) {
  console.error('RESULT: too few beeps matched the schedule, so the spans are not trusted');
  process.exit(1);
}
const at = (s: Step): Span => ({ from: zero + s.t, to: zero + s.t + s.secs });
const of = (kind: string) => schedule.steps.filter((s) => s.kind === kind).map(at);
const spans = { settleIn: of('settleIn')[0]!, breathing: of('breathing'), holds: of('hold') };
if (spans.settleIn.to > duration || spans.holds.at(-1)!.to > duration) {
  console.error('RESULT: the video ends before the last hold does');
  process.exit(1);
}

// --- 2. Play the video through the SDK ---------------------------------------------------
const chest: [number, number][] = [];
const belly: [number, number][] = [];
const events: { t: number; kind: string; code: number }[] = [];
let duplicates = 0;
const sec = (ts: unknown) => Number(ts) / 1e6;
const keep = (line: [number, number][], t: number, val: number) => {
  const last = line.at(-1);
  if (last && t <= last[0]) {
    duplicates++;
    return;
  }
  line.push([t, val]);
};
const sdk = new SmartSpectraSDK({
  apiKey,
  requestedMetrics: noTalking ? [...breathingMetrics] : [...breathingMetrics, MetricType.TALKING],
  enableTelemetry: false,
});
sdk.on('metrics', (buf) => {
  const m = decodeMetrics(buf) as {
    breathing?: { upperTrace?: { timestamp: unknown; value?: number }[]; lowerTrace?: { timestamp: unknown; value?: number }[] };
    face?: { talking?: { timestamp: unknown; detected: boolean }[] };
  };
  for (const s of m.breathing?.upperTrace ?? []) keep(chest, sec(s.timestamp), s.value ?? 0);
  for (const s of m.breathing?.lowerTrace ?? []) keep(belly, sec(s.timestamp), s.value ?? 0);
  for (const k of m.face?.talking ?? []) if (k.detected) events.push({ t: sec(k.timestamp), kind: 'talking', code: 1 });
});
sdk.on('validationStatus', (code, ts) => events.push({ t: sec(ts), kind: 'validation', code }));
sdk.on('error', (code, message) => {
  events.push({ t: -1, kind: 'error', code });
  console.log(`sdk error ${code}: ${message}`);
});
const done = new Promise<void>((resolve) => {
  let started = false;
  sdk.on('processingStatus', (s) => {
    console.log('sdk status ' + s);
    if (s === ProcessingStatus.kRunning) started = true;
    if (s === ProcessingStatus.kError || (started && s === ProcessingStatus.kIdle)) resolve();
  });
});
sdk.useFile(video);
sdk.start();
await done;
await sdk.destroy();

// --- 3. Check the clocks agree, then save -------------------------------------------------
const first = chest[0]?.[0] ?? belly[0]?.[0];
const last = chest.at(-1)?.[0] ?? belly.at(-1)?.[0];
console.log(`samples: ${chest.length} chest, ${belly.length} belly, ${duplicates} repeats dropped, from ${first?.toFixed(2)} s to ${last?.toFixed(2)} s`);
if (first === undefined || last === undefined) {
  console.error('RESULT: the SDK gave no breathing samples for this video');
  process.exit(1);
}
if (last > duration + 2 || first < -2) {
  console.error(`RESULT: sample times (${first.toFixed(1)} to ${last.toFixed(1)} s) are not on the video clock (0 to ${duration.toFixed(1)} s)`);
  process.exit(1);
}
const counts: Record<number, number> = {};
for (const e of events) if (e.kind === 'validation') counts[e.code] = (counts[e.code] ?? 0) + 1;
console.log('validation codes seen: ' + JSON.stringify(counts));

const session = {
  sdk: '3.5.0',
  recordedAt: new Date().toISOString(),
  who: madeUp ? 'synthetic test video' : 'Lino',
  madeUp,
  source: 'phone video played through the SDK with useFile(); times are seconds on the video clock',
  metrics: noTalking ? 'breathing only; TALKING off because this machine has no GPU driver' : 'breathing and TALKING',
  original: original
    ? { name: basename(original), sha256: createHash('sha256').update(readFileSync(original)).digest('hex'), note: 're-encoded to constant 30 fps H.264 without B-frames, 720x1280' }
    : null,
  video: {
    name: basename(video),
    sha256: createHash('sha256').update(readFileSync(video)).digest('hex'),
    seconds: duration,
    fps,
  },
  beeps: { matched: diffs.length, expected: schedule.steps.length, scheduleStart: zero, spread },
  duplicates,
  ...spans,
  chest,
  belly,
  packets: [],
  events,
};
const dir = madeUp ? join('out', 'made-up-sessions') : join('evidence', 'sessions');
mkdirSync(dir, { recursive: true });
const file = join(dir, `${madeUp ? 'made-up-' : ''}g1-video-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
writeFileSync(file, JSON.stringify(session) + '\n', { flag: 'wx' });
console.log(`RESULT: saved ${file}`);
