// Landing page for the web build: scroll reveals, the hero picture, and a hands-on demo
// that rebuilds the invented picture with the app's own scan maths from a simulated chest.
// The chest movement here is simulated and labelled so on the page. It is never shown as
// anyone's real breathing.
import { N, ScanEngine, phantom, pictureScore } from "../../core/engine";
import { verdict } from "../../core/trace";
// The proof board is built from the same files as the README, so the two cannot disagree.
import card from "../../../scorecard.json";
import manifest from "../../../evidence/manifest.json";

const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

const clean = phantom();
const cleanMax = clean.reduce((m, v) => Math.max(m, v), 0);
const engine = new ScanEngine(clean);

function draw(canvas: HTMLCanvasElement, pic: Float32Array) {
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(N, N);
  for (let i = 0; i < pic.length; i++) {
    const g = Math.max(0, Math.min(255, (pic[i]! / cleanMax) * 255));
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = g;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

// ---------- scroll reveals ----------
const io = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    }),
  { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
);
document
  .querySelectorAll(".reveal")
  .forEach((el) => (reduced ? el.classList.add("in") : io.observe(el)));

draw($("heroPic"), clean);

// ---------- the simulated hold ----------
const HOLD_S = 15; // seconds the scan lasts
const BREATH_S = 4; // one breath every 4 seconds
const BREATH_PX = 8; // one normal breath moves the picture 8 pixels, as in the app
let amount = 0; // 0 = perfectly still, 1 = normal breathing all the way through

/** Simulated chest shift in pixels, t seconds into the hold. */
const shiftAt = (t: number) =>
  amount * BREATH_PX * 0.5 * (1 - Math.cos((2 * Math.PI * t) / BREATH_S));

const lab = $<HTMLCanvasElement>("labPic");
const trace = $<HTMLCanvasElement>("trace");
const slider = $<HTMLInputElement>("amt");
const presets = [
  ...document.querySelectorAll<HTMLButtonElement>(".presets .btn"),
];
let running = false;

const WORDS = {
  sharp: "Sharp",
  "some blur": "Some blur",
  ruined: "Ruined",
} as const;
const CLS = { sharp: "sharp", "some blur": "blur", ruined: "ruined" } as const;

function drawTrace(upTo = HOLD_S) {
  const c = trace.getContext("2d")!;
  const w = trace.width,
    h = trace.height,
    pad = 14;
  c.clearRect(0, 0, w, h);
  c.strokeStyle = "#23414f";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, h - pad);
  c.lineTo(w, h - pad);
  c.stroke();
  const y = (px: number) => h - pad - (px / BREATH_PX) * (h - 2 * pad);
  const path = (from: number, to: number, colour: string, width: number) => {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    for (let i = 0; i <= 400; i++) {
      const t = from + ((to - from) * i) / 400;
      const x = (t / HOLD_S) * w;
      i ? c.lineTo(x, y(shiftAt(t))) : c.moveTo(x, y(shiftAt(t)));
    }
    c.stroke();
  };
  path(0, HOLD_S, "#2f5566", 3);
  if (upTo > 0) path(0, upTo, "#83d5df", 4);
}

function showResult(pic: Float32Array) {
  const score = pictureScore(pic, clean);
  const v = verdict(score);
  const el = $("labVerdict");
  el.textContent = WORDS[v];
  el.className = `verdict ${CLS[v]}`;
  $("labScore").textContent = score.toFixed(2);
  $("labState").textContent = "Result";
}

function fullScan() {
  engine.begin();
  for (let k = 0; k < N; k++) engine.addLine(shiftAt(((k + 0.5) / N) * HOLD_S));
  const pic = engine.picture();
  draw(lab, pic);
  $("labLines").textContent = `${N} / ${N}`;
  drawTrace();
  return pic;
}

function readouts() {
  $("labAmt").textContent = `${Math.round(amount * 100)}% of a normal breath`;
  $("labPx").textContent = `${(amount * BREATH_PX).toFixed(1)} px`;
  presets.forEach((b) =>
    b.setAttribute(
      "aria-pressed",
      String(Number(b.dataset.amt) === Math.round(amount * 100)),
    ),
  );
}

// A rebuild and its score take a few milliseconds, so the result follows the slider live.
let pending = 0;
slider.addEventListener("input", () => {
  if (running) return;
  amount = Number(slider.value) / 100;
  readouts();
  cancelAnimationFrame(pending);
  pending = requestAnimationFrame(() => showResult(fullScan()));
});
presets.forEach((b) =>
  b.addEventListener("click", () => {
    if (running) return;
    slider.value = b.dataset.amt ?? "0";
    amount = Number(slider.value) / 100;
    readouts();
    showResult(fullScan());
  }),
);

// "Run the scan": collect the 256 lines over about four seconds, as the app does over the hold.
$("labRun").addEventListener("click", () => {
  if (running) return;
  running = true;
  slider.disabled = true;
  presets.forEach((b) => (b.disabled = true));
  const line = $("labLine");
  const RUN_MS = reduced ? 0 : 4000;
  engine.begin();
  $("labState").textContent = "Scanning";
  $("labVerdict").textContent = "Hold";
  $("labVerdict").className = "verdict sharp";
  $("labScore").textContent = "...";
  const t0 = performance.now();
  const step = (now: number) => {
    const frac = RUN_MS ? Math.min(1, (now - t0) / RUN_MS) : 1;
    const target = Math.round(frac * N);
    while (engine.linesDone < target)
      engine.addLine(shiftAt(((engine.linesDone + 0.5) / N) * HOLD_S));
    const pic = engine.picture(shiftAt(frac * HOLD_S));
    draw(lab, pic);
    $("labLines").textContent = `${engine.linesDone} / ${N}`;
    line.style.top = `${frac * 100}%`;
    line.style.opacity = frac < 1 ? "0.9" : "0";
    drawTrace(frac * HOLD_S);
    if (frac < 1) requestAnimationFrame(step);
    else {
      showResult(pic);
      running = false;
      slider.disabled = false;
      presets.forEach((b) => (b.disabled = false));
    }
  };
  requestAnimationFrame(step);
});

readouts();
showResult(fullScan());

// ---------- proof board ----------
const REPO = "https://github.com/linoxbt/mri-dry-run/blob/main/";
interface Run {
  id: string;
  status: string;
  result: string;
  file: string;
}
function proofBoard() {
  const latest = new Map<string, Run>();
  for (const r of (manifest as { runs: Run[] }).runs) latest.set(r.id, r);
  const rows = (card as { groups: { rows: string[][] }[] }).groups.flatMap(
    (g) => g.rows,
  );
  const body = document.getElementById("proofRows");
  const score = document.getElementById("proofScore");
  if (!body || !score) return;
  const pass = rows.filter(([id]) => latest.get(id!)?.status === "PASS").length;
  score.replaceChildren(String(pass));
  const total = document.createElement("span");
  total.textContent = `/${rows.length}`;
  score.append(total);
  body.replaceChildren(
    ...rows.map(([id, claim]) => {
      const r = latest.get(id!);
      const tr = document.createElement("tr");
      const cell = (text: string) => {
        const td = document.createElement("td");
        td.textContent = text;
        tr.append(td);
        return td;
      };
      cell(id!);
      cell(claim!);
      const res = cell(r ? r.result : "not measured yet");
      if (r) {
        const a = document.createElement("a");
        a.href = REPO + r.file;
        a.textContent = "proof";
        res.append(" ", a);
      }
      const pill = document.createElement("span");
      const status = r?.status ?? "NOT RUN";
      pill.className = `pill ${status === "PASS" ? "pass" : status === "FAIL" ? "fail" : "notrun"}`;
      pill.textContent = status;
      cell("").append(pill);
      return tr;
    }),
  );
}
proofBoard();

// ---------- demo video ----------
// The video file is not in the repository (video stays out of it). A build without it says so.
const video = document.getElementById("demoVideo") as HTMLVideoElement | null;
video?.querySelector("source")?.addEventListener("error", () => {
  const note = document.createElement("p");
  note.className = "note";
  note.textContent =
    "This copy of the page was built without the demo video file. The README links to the demo.";
  video.replaceWith(note);
});
