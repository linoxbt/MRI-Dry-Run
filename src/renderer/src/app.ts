// MRI Dry Run: the screens from spec section 5, with the exact words from section 7.
import { N, ScanEngine, phantom } from "../../core/engine";
import { CFG, learnBreath, type Sample } from "../../core/trace";
import { Noise, say } from "./audio";
import { ScanRun, type TryResult } from "./scan";
import {
  LiveSource,
  RecordedSource,
  now,
  type Feed,
  type RecordedTry,
  type Recording,
  type Source,
} from "./source";
import recording from "./recorded/session.json";

type State =
  | "welcome"
  | "consent"
  | "framing"
  | "warmup"
  | "ready"
  | "command"
  | "scanning"
  | "unreadable"
  | "result"
  | "compare"
  | "error";

const rec = recording as unknown as Recording;
const clean = phantom();
const cleanMax = clean.reduce((m, v) => Math.max(m, v), 0);
const engine = new ScanEngine(clean);
const noise = new Noise();
const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;

const STATUS = [
  "not started",
  "stopped",
  "starting",
  "running",
  "stopping",
  "error",
];
const VERDICT_WORDS = {
  sharp: "Sharp",
  "some blur": "Some blur",
  ruined: "Ruined",
} as const;
const VERDICT_CLASS = {
  sharp: "teal",
  "some blur": "gold",
  ruined: "coral",
} as const;
const HINTS: Record<number, string> = {
  1: "I can\u2019t see your face. Sit in the middle of the picture.",
  2: "I can see more than one person. Only one person, please.",
  3: "Move to the middle of the picture.",
  5: "Too dark. Add a light in front of you.",
  6: "Too bright. Move away from the window.",
  7: "I can\u2019t see your chest.",
  12: "Keep still.",
  13: "Move back a little.",
  14: "Come a little closer.",
  15: "Move down a little in the picture.",
  16: "Move up a little in the picture.",
  17: "Face the camera.",
};
const ERRORS: Record<number, string> = {
  2: "The SmartSpectra key was not accepted. Check the key in your .env file.",
  4: "Your SmartSpectra credits have run out. Check your plan in the Presage portal.",
  5: "No internet connection. SmartSpectra needs the internet to check the key.",
  6: "The SmartSpectra service is not answering. Try again in a minute.",
  7: "No camera found, or another app is using it.",
  13: "Your SmartSpectra plan does not allow talking detection.",
  14: "The camera is too slow for a reliable reading. Close other apps and add light.",
};

// ---------- state ----------
let state: State = "welcome";
let source: Source | null = null;
let talking = false;
let viewOk = false;
let viewOkSince = NaN;
let hint = "";
let line: "chest" | "belly" = "chest";
let breathSize = 0;
let holdSeconds = 15;
let run: ScanRun | null = null;
let recordedTry: RecordedTry | null = null;
let restUntil = 0;
const tries: TryResult[] = [];
const warm = { chest: [] as Sample[], belly: [] as Sample[], t0: 0 };
const lines = { chest: [] as Sample[], belly: [] as Sample[] };
let tick = 0;

const feed: Feed = {
  chest: (s) => onSample("chest", s),
  belly: (s) => onSample("belly", s),
  view: (ok, code, h) => {
    if (ok && !viewOk) viewOkSince = now();
    viewOk = ok;
    hint = ok
      ? ""
      : HINTS[code] || h || "Sit still in the middle of the picture.";
    run?.guard.validation(ok, now());
  },
  talking: (on) => (talking = on),
  status: (s) =>
    setStatus(source?.recorded ? "recorded session" : (STATUS[s] ?? String(s))),
  stream: (s) => {
    const v = $<HTMLVideoElement>("cam");
    v.srcObject = s;
  },
  error: (code) => {
    if (state === "welcome") return;
    showError(
      ERRORS[code] ??
        `SmartSpectra stopped (error ${code}). Check the camera and the internet, then try again.`,
    );
  },
};

function onSample(which: "chest" | "belly", s: Sample) {
  const keep = lines[which];
  keep.push(s);
  while (keep.length && s.t - keep[0]!.t > 25) keep.shift();
  if (state === "warmup") warm[which].push(s);
  if (state === "scanning" && run && which === line) run.sample(s);
}

// ---------- drawing ----------
function setStatus(words: string) {
  $("status").textContent = `SmartSpectra 3.5.0 / ${words}`;
}

function drawPicture(canvas: HTMLCanvasElement, pic: Float32Array) {
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(N, N);
  for (let i = 0; i < pic.length; i++) {
    const g = Math.max(0, Math.min(255, (pic[i]! / cleanMax) * 255));
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = g;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

function drawLine() {
  const c = $<HTMLCanvasElement>("line");
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, c.width, c.height);
  const t1 = now();
  const show: ("chest" | "belly")[] =
    state === "warmup" ? ["chest", "belly"] : [line];
  for (const which of show) {
    const pts = lines[which].filter((s) => t1 - s.t < 20);
    if (pts.length < 2) continue;
    const vs = pts.map((p) => p.v);
    const lo = Math.min(...vs),
      hi = Math.max(...vs),
      span = Math.max(hi - lo, breathSize || 1e-6);
    const css = getComputedStyle(document.documentElement);
    ctx.strokeStyle = css
      .getPropertyValue(which === "chest" ? "--teal" : "--gold")
      .trim();
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = c.width * (1 - (t1 - p.t) / 20);
      const y = c.height - 8 - ((p.v - lo) / span) * (c.height - 16);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();
  }
  $("lineLabel").textContent =
    state === "warmup"
      ? "Cyan: chest / Gold: belly / last 20 seconds"
      : `Your ${line} / last 20 seconds`;
}

// ---------- screens ----------
// The web page (Netlify) has no Electron bridge: it can only play the recorded session,
// and it stores nothing, so Save and Delete everything are left out there.
const WEB = !("dryrun" in window);
const keepButtons = (): Btn[] =>
  WEB
    ? []
    : [
        { label: "Save this", go: save },
        { label: "Delete everything", go: deleteAll },
      ];

// Numbered section labels, like an imaging suite's signage. Words in the title stay as the spec wrote them.
const EYEBROW: Record<State, string> = {
  welcome: "00 \u00b7 Practice",
  consent: "01 \u00b7 Consent",
  framing: "02 \u00b7 Camera check",
  warmup: "03 \u00b7 Warm-up",
  ready: "04 \u00b7 Ready",
  command: "05 \u00b7 Command",
  scanning: "06 \u00b7 Scanning",
  unreadable: "Can\u2019t read you",
  result: "07 \u00b7 Result",
  compare: "08 \u00b7 Compare",
  error: "Stopped",
};

interface Btn {
  label: string;
  go: () => void;
  primary?: boolean;
  disabled?: boolean;
  id?: string;
}
// Headlines are two-tone, as in VitalScan: the words after `accent` take a second colour.
// Without `accent`, a two-sentence line is split after its first sentence.
function sayTwoTone(
  text: string,
  cls: string,
  accent?: string,
  accentCls = "dim",
) {
  const el = $("say");
  el.className = "";
  let i = accent ? text.indexOf(accent) : -1;
  if (i < 0 && !accent) {
    const m = /\. (?=\S)/.exec(text);
    i = m ? m.index + 2 : -1;
  }
  if (i <= 0) {
    el.textContent = text;
    el.className = cls;
    return;
  }
  const a = document.createElement("span");
  a.className = cls;
  a.textContent = text.slice(0, i);
  const b = document.createElement("span");
  b.className = accentCls;
  b.textContent = text.slice(i);
  el.replaceChildren(a, b);
}

function setProgress(frac: number) {
  $("progress").style.width = `${Math.round(frac * 100)}%`;
  $("sweep").style.top = `${Math.round(frac * 338)}px`;
}

function screen(o: {
  say: string;
  sub?: string;
  cls?: string;
  accent?: string;
  accentCls?: string;
  view?: "pic" | "cam" | "compare" | "none";
  buttons?: Btn[];
  extra?: HTMLElement | null;
}) {
  const label = EYEBROW[state];
  const step = /^(\d\d) /.exec(label)?.[1];
  $("eyebrow").replaceChildren(label);
  if (step && step !== "00") {
    const pg = document.createElement("span");
    pg.className = "pager";
    pg.textContent = `${step} / 08`;
    $("eyebrow").append(pg);
  }
  document.querySelector("#instrument .chooser")?.remove();
  sayTwoTone(o.say, o.cls ?? "", o.accent, o.accentCls);
  const body = document.body.classList;
  body.toggle("hero", state === "welcome");
  body.toggle("light", state === "consent");
  body.toggle("scanning", state === "scanning");
  setProgress(state === "result" ? 1 : 0);
  const stage = $("stage");
  stage.classList.remove("enter");
  void stage.offsetWidth; // restart the rise-in for the new screen
  stage.classList.add("enter");
  $("sub").textContent = o.sub ?? "";
  $("clock").textContent = "";
  const box = $("controls");
  box.replaceChildren();
  if (o.extra) box.append(o.extra);
  const row = document.createElement("div");
  row.className = "row";
  for (const b of o.buttons ?? []) {
    const el = document.createElement("button");
    el.textContent = b.label;
    if (b.primary) el.className = "primary";
    if (b.id) el.id = b.id;
    el.disabled = !!b.disabled;
    el.addEventListener("click", b.go);
    row.append(el);
  }
  box.append(row);
  const view = o.view ?? "none";
  $("picWrap").hidden = view !== "pic";
  $("camWrap").hidden = view !== "cam";
  $("compareWrap").hidden = view !== "compare";
  document.querySelector("main")!.classList.toggle("wide", view === "compare");
  $("lineWrap").hidden = !(
    state === "warmup" ||
    state === "scanning" ||
    state === "framing"
  );
  (row.querySelector("button.primary") as HTMLButtonElement | null)?.focus();
}

function go(next: State) {
  state = next;
  ({
    welcome,
    consent,
    framing,
    warmup,
    ready,
    command,
    scanning,
    unreadable: () => {},
    result,
    compare,
    error: () => {},
  })[next]();
}

function welcome() {
  source?.stop();
  source = null;
  $("banner").hidden = true;
  setStatus("stopped");
  drawPicture($("heroPic"), clean); // the invented picture with no movement at all
  if (WEB) {
    screen({
      say: "Practise the breath-hold before your scan.",
      accent: "before your scan.",
      accentCls: "accent",
      sub: "This web page plays a recorded session. Practice with your own webcam needs the desktop app.",
      buttons: [
        { label: "Play a recorded session", primary: true, go: startRecorded },
      ],
    });
    return;
  }
  screen({
    say: "Practise the breath-hold before your scan.",
    accent: "before your scan.",
    accentCls: "accent",
    sub: "Use your webcam, or play a recorded session if you have no SmartSpectra key.",
    buttons: [
      { label: "Start", primary: true, go: () => go("consent") },
      { label: "Play a recorded session", go: startRecorded },
    ],
  });
}

function consent() {
  const box = document.createElement("div");
  box.className = "consent";
  box.innerHTML = `
    <div class="left">
      <h2>Before we turn on the camera</h2>
      <p class="intro">MRI Dry Run watches your chest to see if you are breathing or holding.</p>
      <label><input type="checkbox" id="agree" /> I am the person in front of the camera, and I agree.</label>
    </div>
    <div class="right">
      <ol>
        <li>The picture you will see is invented. It is not a scan of you.</li>
        <li>Breathing is worked out on this computer. We do not save video.</li>
        <li>Presage makes the camera software. It gets key, device and usage checks over the internet. We turned its optional usage reports off.</li>
        <li>Nothing is saved unless you press Save. Delete everything removes it.</li>
      </ol>
      <p class="note">This is practice only. It does not diagnose or treat anything, and it cannot tell you how your real scan will go. Follow your clinic\u2019s instructions.</p>
      <p class="note">Skip this if you have a heart or lung condition, are pregnant, or have been told not to hold your breath. Stop if you feel dizzy.</p>
    </div>`;
  screen({
    say: "",
    extra: box,
    buttons: [
      {
        label: "Turn on the camera",
        primary: true,
        disabled: true,
        id: "camOn",
        go: () => go("framing"),
      },
      { label: "Not now", go: () => go("welcome") },
    ],
  });
  // The buttons sit under the tick box, in the left column of the paper section.
  box.querySelector(".left")!.append($("controls").querySelector(".row")!);
  $<HTMLInputElement>("agree").addEventListener("change", (e) => {
    $<HTMLButtonElement>("camOn").disabled = !(e.target as HTMLInputElement)
      .checked;
  });
  $("agree").focus();
}

async function framing() {
  screen({ say: "Starting the camera.", view: "cam" });
  const key = await window.dryrun.apiKey();
  if (!key)
    return showError(
      "There is no SmartSpectra key. Put it in the .env file, or play a recorded session.",
    );
  viewOk = false;
  viewOkSince = NaN;
  source = new LiveSource(key, feed);
  try {
    await source.start();
  } catch (e) {
    return showError(`The camera could not start: ${(e as Error).message}`);
  }
}

function startRecorded() {
  const src = new RecordedSource(rec, feed);
  source = src;
  $("banner").hidden = false;
  $("bannerFrom").textContent =
    " Lino\u2019s own breathing, filmed on a phone and played through SmartSpectra. Talking detection was off.";
  void src.start();
  go("warmup");
}

function warmup() {
  warm.chest = [];
  warm.belly = [];
  warm.t0 = now();
  if (source instanceof RecordedSource) source.play(rec.settleIn.from);
  noise.play("tune");
  screen({
    say: "Breathe normally.",
    sub: "Learning your breath.",
    view: "none",
  });
}

function warmupTick() {
  const secs = now() - warm.t0;
  $("clock").textContent =
    secs < 35 ? `${Math.ceil(35 - secs)} seconds` : "Almost there.";
  if (secs < 35) return;
  const c = learnBreath(warm.chest),
    b = learnBreath(warm.belly);
  const ok = (x: { size: number; breaths: number }) =>
    x.size > 0 && x.breaths >= CFG.minBreaths;
  const pick =
    ok(c) && (!ok(b) || c.breaths >= b.breaths)
      ? "chest"
      : ok(b)
        ? "belly"
        : null;
  if (pick) {
    line = pick;
    breathSize = (pick === "chest" ? c : b).size;
    noise.stop();
    go("ready");
  } else if (secs > 75) {
    noise.stop();
    source instanceof RecordedSource && source.pause();
    showUnreadable(
      "I couldn\u2019t learn your breathing. Sit still, breathe normally, and check the light.",
      "warmup",
    );
  }
}

function ready() {
  if (source instanceof RecordedSource) source.pause();
  const box = document.createElement("div");
  box.className = "chooser";
  const recorded = source?.recorded;
  const lengths = recorded ? [10, 15] : [10, 15, 20];
  if (!lengths.includes(holdSeconds)) holdSeconds = 15;
  box.innerHTML = `<p class="label">Hold for</p><div class="row" id="lengths"></div>${
    recorded
      ? '<p class="label">Recorded try to play</p><div class="row wrap" id="recTries"></div>'
      : ""
  }<p class="muted" id="rest"></p>`;
  const lenRow = box.querySelector("#lengths")!;
  for (const n of lengths) {
    const b = document.createElement("button");
    b.textContent = `${n} seconds`;
    b.setAttribute("aria-pressed", String(n === holdSeconds));
    b.addEventListener("click", () => {
      holdSeconds = n;
      lenRow
        .querySelectorAll("button")
        .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    });
    lenRow.append(b);
  }
  if (recorded) {
    const row = box.querySelector("#recTries")!;
    if (!recordedTry) recordedTry = rec.tries[0]!;
    for (const t of rec.tries) {
      const b = document.createElement("button");
      b.textContent = t.label;
      b.setAttribute("aria-pressed", String(t === recordedTry));
      b.addEventListener("click", () => {
        recordedTry = t;
        row
          .querySelectorAll("button")
          .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      });
      row.append(b);
    }
  }
  screen({
    say: "When the voice says hold, stop. Do not take a small breath in first.",
    sub: `Press Space to start. Reading your ${line}.`,
    view: tries.length ? "pic" : "none",
    extra: box,
    buttons: [
      {
        label: "Start the scan",
        primary: true,
        id: "startScan",
        go: startScan,
      },
      ...(tries.length >= 2
        ? [{ label: "Compare tries", go: () => go("compare") }]
        : []),
    ],
  });
  // The choosers sit in the right-hand column, above the readout, so the screen fits.
  $("instrument").prepend(box);
}

function startScan() {
  if (state !== "ready" || now() < restUntil) return;
  go("command");
}

async function command() {
  screen({ say: "Breathe in. Breathe out. Hold.", view: "none" });
  let t0: number;
  if (source instanceof RecordedSource && recordedTry) {
    // The recording heard "Breathe in" about 5 s before its try began. Play it from there.
    const wall = source.play(recordedTry.from - 5);
    void say("Breathe in. Breathe out. Hold.");
    await new Promise((r) => setTimeout(r, 5000));
    t0 = wall + 5;
  } else {
    await say("Breathe in. Breathe out. Hold.");
    t0 = now();
  }
  if (state !== "command") return;
  run = new ScanRun(engine, breathSize, holdSeconds, t0);
  go("scanning");
}

function scanning() {
  noise.play("scan");
  screen({
    say: "Good. Stay like that.",
    cls: "teal",
    sub: "Esc stops. This is an invented picture, not a scan of you.",
    view: "pic",
  });
}

function scanTick() {
  if (!run) return;
  const t = now();
  const left = Math.max(0, run.t0 + run.holdSeconds - t);
  $("clock").textContent = `${Math.ceil(left)} seconds`;
  if (tick % 3 === 0) {
    drawPicture($("pic"), run.picture());
    setProgress(run.linesDone / N);
  }
  const breathing = run.breathing;
  $("say").textContent = breathing
    ? "You breathed. Hold again now."
    : "Good. Stay like that.";
  $("say").className = breathing ? "gold" : "teal";
  const bad = run.check(t, talking);
  if (bad) return endScan(bad);
  if (run.done) return endScan(null);
}

function endScan(bad: "gap" | "validation" | "talking" | "stopped" | null) {
  noise.stop();
  if (source instanceof RecordedSource) source.pause();
  const r = run!;
  run = null;
  void say("Breathe normally.");
  if (!source?.recorded) restUntil = now() + 20;
  if (bad === "stopped") {
    state = "unreadable";
    return showUnreadable("Stopped. This try doesn\u2019t count.", "ready");
  }
  if (bad) {
    const why = {
      gap: "No breathing signal for more than 1.5 seconds.",
      validation:
        "The camera view was not good enough for more than 1.5 seconds.",
      talking: "I saw you talking.",
    }[bad];
    state = "unreadable";
    return showUnreadable(
      `I couldn\u2019t see your chest, so this try doesn\u2019t count. ${why}`,
      "ready",
    );
  }
  tries.push(
    r.result(clean, recordedTry && source?.recorded ? recordedTry.label : null),
  );
  go("result");
}

function resultWords(t: TryResult) {
  const held =
    t.heldSeconds >= t.holdSeconds
      ? `You held for ${t.holdSeconds} seconds.`
      : `You held for ${t.heldSeconds} of ${t.holdSeconds} seconds.`;
  return `${VERDICT_WORDS[t.verdict]}. ${held}`;
}

function result() {
  const t = tries.at(-1)!;
  drawPicture($("pic"), t.picture);
  screen({
    say: resultWords(t),
    cls: VERDICT_CLASS[t.verdict],
    accent: resultWords(t).slice(VERDICT_WORDS[t.verdict].length + 2),
    accentCls: "ink",
    sub: t.recorded ? `Recorded try: ${t.recorded}.` : "Breathe normally.",
    view: "pic",
    buttons: [
      { label: "Try again", primary: true, id: "again", go: () => go("ready") },
      ...(tries.length >= 2
        ? [{ label: "Compare tries", go: () => go("compare") }]
        : []),
      ...keepButtons(),
    ],
  });
}

function compare() {
  const first = tries[0]!,
    last = tries.at(-1)!;
  drawPicture($("picA"), first.picture);
  drawPicture($("picB"), last.picture);
  $("wordsA").textContent = resultWords(first);
  $("wordsA").className = VERDICT_CLASS[first.verdict];
  $("wordsB").textContent = resultWords(last);
  $("wordsB").className = VERDICT_CLASS[last.verdict];
  $("labelB").textContent =
    tries.length === 2 ? "Second try" : `Try ${tries.length}`;
  screen({
    say: "",
    view: "compare",
    buttons: [
      { label: "Try again", primary: true, go: () => go("ready") },
      ...keepButtons(),
    ],
  });
}

function showUnreadable(text: string, back: State) {
  state = "unreadable";
  screen({
    say: text,
    cls: "coral",
    view: "none",
    buttons: [{ label: "Try again", primary: true, go: () => go(back) }],
  });
}

function showError(text: string) {
  noise.stop();
  source?.stop();
  state = "error";
  screen({
    say: text,
    cls: "coral",
    buttons: [{ label: "Back", primary: true, go: () => go("welcome") }],
  });
}

async function save() {
  const r = (x: number) => Math.round(x * 1000) / 1000;
  const file = await window.dryrun.saveTry(
    JSON.stringify({
      app: "MRI Dry Run",
      savedAt: new Date().toISOString(),
      mode: source?.recorded ? "recorded session" : "live",
      tries: tries.map((t) => ({
        verdict: t.verdict,
        score: r(t.score),
        holdSeconds: t.holdSeconds,
        heldSeconds: t.heldSeconds,
        recordedTry: t.recorded,
        line: t.samples.map((s) => [r(s.t), r(s.v)]),
      })),
    }),
  );
  $("sub").textContent =
    `Saved in the app folder: ${file.split(/[\\/]/).pop()}`;
}

async function deleteAll() {
  const n = await window.dryrun.deleteAll();
  tries.length = 0;
  $("sub").textContent = "";
  go("welcome");
  $("sub").textContent =
    `Deleted ${n} saved file${n === 1 ? "" : "s"} and cleared this session.`;
}

// ---------- console readout ----------
function readout() {
  const el = $("readout");
  if (state === "welcome") {
    if (el.childElementCount) el.replaceChildren();
    return;
  }
  const show = ["warmup", "ready", "command", "scanning", "result"].includes(
    state,
  );
  // The right side holds the picture; where it is full, the readout sits under the words instead.
  const host = $(state === "ready" ? "instrument" : "words");
  if (el.parentElement !== host) host.append(el);
  if (!show) {
    if (el.childElementCount) el.replaceChildren();
    return;
  }
  const last = tries.at(-1);
  const linesNow =
    state === "scanning" && run
      ? run.linesDone
      : state === "result" && last
        ? N
        : 0;
  const rows: [string, string][] = [
    ["Source", source?.recorded ? "Recorded session" : "Live camera"],
    [
      "Signal",
      state === "warmup"
        ? "Chest and belly"
        : line === "chest"
          ? "Upper chest"
          : "Belly",
    ],
    ["Hold", `${holdSeconds} s`],
    ["Lines", `${linesNow} / ${N}`],
  ];
  if (state === "result" && last)
    rows.push(["Picture score", last.score.toFixed(2)]);
  const html = rows
    .map(([k, v]) => `<li><span>${k}</span><span>${v}</span></li>`)
    .join("");
  if (el.innerHTML !== html) el.innerHTML = html;
}

// ---------- loop and keys ----------
setInterval(() => {
  tick++;
  if (state === "framing") {
    $("say").textContent = viewOk
      ? "Good. Stay there."
      : hint || "Looking for you.";
    if (viewOk && now() - viewOkSince >= 3) go("warmup");
  } else if (state === "warmup") warmupTick();
  else if (state === "scanning") scanTick();
  else if (state === "ready") {
    const wait = Math.ceil(restUntil - now());
    $("rest").textContent =
      wait > 0 ? `Rest for ${wait} more seconds before the next try.` : "";
    const b = document.getElementById("startScan") as HTMLButtonElement | null;
    if (b) b.disabled = wait > 0;
  } else if (state === "result") {
    const wait = Math.ceil(restUntil - now());
    const b = document.getElementById("again") as HTMLButtonElement | null;
    if (b) {
      b.disabled = wait > 0;
      b.textContent = wait > 0 ? `Try again in ${wait} s` : "Try again";
    }
  }
  if (!$("lineWrap").hidden) drawLine();
  readout();
}, 100);

document.addEventListener("keydown", (e) => {
  if (e.code === "Space" && state === "ready") {
    e.preventDefault();
    startScan();
  } else if (e.code === "Escape") {
    if (state === "scanning") endScan("stopped");
    else if (state === "warmup" || state === "framing") go("welcome");
  }
});

// Noise controls are on screen before the noise first plays, starting at 30%.
$<HTMLInputElement>("vol").addEventListener("input", (e) =>
  noise.set(Number((e.target as HTMLInputElement).value) / 100, noise.muted),
);
$("mute").addEventListener("click", () => {
  noise.set(noise.volume, !noise.muted);
  $("mute").textContent = noise.muted ? "Unmute" : "Mute";
  $("mute").setAttribute("aria-pressed", String(noise.muted));
});

export function startApp() {
  go("welcome");
  if (location.hash === "#recorded") startRecorded();
}
