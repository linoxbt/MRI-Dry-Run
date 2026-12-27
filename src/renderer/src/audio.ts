// Voice and scanner noise. Every voice line is also on screen; noise has a volume and a mute.

export function say(text: string): Promise<void> {
  return new Promise((resolve) => {
    const fallback = window.setTimeout(resolve, 900 + text.length * 70);
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.95;
      u.onend = () => {
        clearTimeout(fallback);
        resolve();
      };
      speechSynthesis.speak(u);
    } catch {
      /* no voice on this machine: the text is on screen and the fallback timer moves on */
    }
  });
}

/** Made-up scanner sounds: a low tuning hum for the warm-up, a knocking rhythm while scanning. */
export class Noise {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private nodes: AudioNode[] = [];
  volume = 0.3;
  muted = false;

  private setup() {
    if (this.ctx) return this.ctx;
    this.ctx = new AudioContext();
    this.out = this.ctx.createGain();
    this.out.connect(this.ctx.destination);
    this.apply();
    return this.ctx;
  }
  apply() {
    if (this.out) this.out.gain.value = this.muted ? 0 : this.volume * 0.5;
  }
  set(volume: number, muted: boolean) {
    this.volume = volume;
    this.muted = muted;
    this.apply();
  }
  play(kind: "tune" | "scan") {
    this.stop();
    const ctx = this.setup();
    void ctx.resume();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = kind === "scan" ? 900 : 300;
    band.Q.value = kind === "scan" ? 6 : 1.5;
    const level = ctx.createGain();
    level.gain.value = kind === "scan" ? 0 : 0.5;
    noise.connect(band).connect(level).connect(this.out!);
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.type = kind === "scan" ? "square" : "sine";
    lfo.frequency.value = kind === "scan" ? 4 : 0.25;
    depth.gain.value = kind === "scan" ? 0.6 : 0.3;
    lfo.connect(depth).connect(level.gain);
    const hum = ctx.createOscillator();
    const humLevel = ctx.createGain();
    hum.frequency.value = kind === "scan" ? 180 : 110;
    humLevel.gain.value = 0.15;
    hum.connect(humLevel).connect(this.out!);
    noise.start();
    lfo.start();
    hum.start();
    this.nodes = [noise, lfo, hum];
  }
  stop() {
    for (const n of this.nodes) (n as AudioScheduledSourceNode).stop();
    this.nodes = [];
  }
}
