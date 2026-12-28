// Scan engine: applies one body shift per collected line, then rebuilds the picture.
export const N = 256;
const HALF = N / 2;
const BITS = Math.log2(N);

const cosT = new Float64Array(HALF),
  sinT = new Float64Array(HALF),
  rev = new Uint16Array(N);
for (let i = 0; i < HALF; i++) {
  cosT[i] = Math.cos((2 * Math.PI * i) / N);
  sinT[i] = Math.sin((2 * Math.PI * i) / N);
}
for (let i = 0; i < N; i++) {
  let r = 0;
  for (let b = 0; b < BITS; b++) r |= ((i >> b) & 1) << (BITS - 1 - b);
  rev[i] = r;
}
const tr = new Float64Array(N),
  ti = new Float64Array(N);

/** In-place 1D FFT over a strided row or column. sign -1 = forward, +1 = inverse (unscaled). */
function fft1(re: Float64Array, im: Float64Array, off: number, stride: number, sign: 1 | -1) {
  for (let i = 0; i < N; i++) {
    tr[rev[i]!] = re[off + i * stride]!;
    ti[rev[i]!] = im[off + i * stride]!;
  }
  for (let len = 2; len <= N; len <<= 1) {
    const h = len >> 1,
      q = N / len;
    for (let i = 0; i < N; i += len)
      for (let j = 0; j < h; j++) {
        const c = cosT[j * q]!,
          s = sign * sinT[j * q]!,
          a = i + j,
          b = a + h;
        const x = tr[b]! * c - ti[b]! * s,
          y = tr[b]! * s + ti[b]! * c;
        tr[b] = tr[a]! - x;
        ti[b] = ti[a]! - y;
        tr[a] = tr[a]! + x;
        ti[a] = ti[a]! + y;
      }
  }
  for (let i = 0; i < N; i++) {
    re[off + i * stride] = tr[i]!;
    im[off + i * stride] = ti[i]!;
  }
}
function fft2(re: Float64Array, im: Float64Array, sign: 1 | -1) {
  for (let y = 0; y < N; y++) fft1(re, im, y * N, 1, sign);
  for (let x = 0; x < N; x++) fft1(re, im, x, N, sign);
}

export class ScanEngine {
  private readonly kRe: Float64Array;
  private readonly kIm = new Float64Array(N * N);
  private readonly shifts = new Float64Array(N);
  // Work space for picture(), reused: the scan redraws several times a second.
  private readonly re = new Float64Array(N * N);
  private readonly im = new Float64Array(N * N);
  private done = 0;
  constructor(phantom: Float32Array) {
    this.kRe = Float64Array.from(phantom);
    fft2(this.kRe, this.kIm, -1);
  }
  begin() {
    this.done = 0;
    this.shifts.fill(0);
  }
  get linesDone() {
    return this.done;
  }
  /** Collect the next line. shiftPx = how far the body has moved, in pixels, at this line's time. */
  addLine(shiftPx: number) {
    if (this.done < N) this.shifts[this.done++] = shiftPx;
  }
  /**
   * Lines run from -N/2 to N/2-1, in time order. Lines not collected yet use `nowPx`,
   * so the live picture answers: "what do I get if I hold still from this moment?"
   */
  picture(nowPx = 0): Float32Array {
    const re = this.re,
      im = this.im;
    for (let line = 0; line < N; line++) {
      const ky = line - HALF,
        row = (ky + N) % N;
      const d = line < this.done ? this.shifts[line]! : nowPx;
      const p = (-2 * Math.PI * ky * d) / N,
        c = Math.cos(p),
        s = Math.sin(p);
      for (let x = 0; x < N; x++) {
        const i = row * N + x,
          a = this.kRe[i]!,
          b = this.kIm[i]!;
        re[i] = a * c - b * s;
        im[i] = a * s + b * c;
      }
    }
    fft2(re, im, 1);
    const out = new Float32Array(N * N),
      k = 1 / (N * N);
    for (let i = 0; i < out.length; i++) out[i] = Math.hypot(re[i]!, im[i]!) * k;
    return out;
  }
}

/** Mean structural similarity, 8x8 blocks, 0..1. Used for results and evidence only. */
export function similarity(a: Float32Array, b: Float32Array): number {
  const B = 8,
    C1 = 1e-4,
    C2 = 9e-4;
  let sum = 0,
    cnt = 0;
  for (let y = 0; y < N; y += B)
    for (let x = 0; x < N; x += B) {
      let ma = 0,
        mb = 0,
        aa = 0,
        bb = 0,
        ab = 0;
      for (let j = 0; j < B; j++)
        for (let i = 0; i < B; i++) {
          const p = a[(y + j) * N + x + i]!,
            q = b[(y + j) * N + x + i]!;
          ma += p;
          mb += q;
          aa += p * p;
          bb += q * q;
          ab += p * q;
        }
      const n = B * B;
      ma /= n;
      mb /= n;
      if (ma < 0.01 && mb < 0.01) continue; // skip empty background
      const va = aa / n - ma * ma,
        vb = bb / n - mb * mb,
        cv = ab / n - ma * mb;
      sum += ((2 * ma * mb + C1) * (2 * cv + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
      cnt++;
    }
  return cnt ? sum / cnt : 0;
}

/** Best similarity over whole-pixel vertical offsets: where you hold does not matter, only that you hold. */
export function pictureScore(pic: Float32Array, clean: Float32Array): number {
  let best = 0;
  const moved = new Float32Array(N * N);
  for (let s = -12; s <= 12; s++) {
    for (let y = 0; y < N; y++)
      moved.set(pic.subarray(((y + s + N) % N) * N, ((y + s + N) % N) * N + N), y * N);
    best = Math.max(best, similarity(moved, clean));
  }
  return best;
}

/** Invented body cross-section. Never replace this with a real scan. */
export function phantom(): Float32Array {
  const img = new Float32Array(N * N);
  const e = (cx: number, cy: number, a: number, b: number, v: number, deg = 0) => {
    const t = (deg * Math.PI) / 180,
      c = Math.cos(t),
      s = Math.sin(t);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const X = (x - HALF) / HALF - cx,
          Y = (y - HALF) / HALF - cy,
          u = X * c + Y * s,
          w = -X * s + Y * c;
        if ((u / a) ** 2 + (w / b) ** 2 <= 1) img[y * N + x] = v;
      }
  };
  e(0, 0, 0.82, 0.6, 0.85);
  e(0, 0, 0.76, 0.54, 0.35);
  e(-0.3, -0.06, 0.4, 0.36, 0.6, -12);
  e(0.48, 0.02, 0.17, 0.22, 0.5, 15);
  e(0.2, -0.22, 0.24, 0.15, 0.22);
  e(0, 0.3, 0.13, 0.12, 0.75);
  e(0, 0.3, 0.05, 0.05, 0.95);
  e(-0.03, 0.13, 0.045, 0.045, 1);
  e(0.08, 0.13, 0.045, 0.045, 0.9);
  e(-0.34, -0.1, 0.035, 0.035, 0.95);
  e(-0.22, 0.05, 0.03, 0.03, 0.95);
  e(-0.45, 0.05, 0.04, 0.04, 0.25);
  return img;
}
