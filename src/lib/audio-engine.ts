/**
 * Web Audio engine: dual-element crossfade + 10-band EQ + gain.
 * Adapted from Lovable project for Electron renderer.
 */
import Hls from "hls.js";

export const EQ_BANDS = [60, 170, 310, 600, 1000, 3000, 6000, 12000, 14000, 16000];

export type EqPreset = { name: string; gains: number[] };

export const EQ_PRESETS: EqPreset[] = [
  { name: "Flat",         gains: [0,  0,  0,  0,  0,  0,  0,  0,  0,  0] },
  { name: "Bass Boost",   gains: [7,  6,  5,  3,  1,  0,  0,  0,  0,  0] },
  { name: "Treble Boost", gains: [0,  0,  0,  0,  0,  2,  4,  6,  7,  8] },
  { name: "Vocal",        gains: [-2,-1,  0,  2,  4,  5,  4,  2,  0, -1] },
  { name: "Rock",         gains: [5,  4,  3,  1, -1, -1,  1,  3,  4,  5] },
  { name: "Pop",          gains: [-1, 1,  3,  4,  4,  3,  1,  0, -1, -1] },
  { name: "Electronic",   gains: [4,  3,  1,  0, -2,  1,  2,  3,  4,  5] },
  { name: "Jazz",         gains: [3,  2,  1,  2, -1, -1,  0,  1,  2,  3] },
];

type Slot = {
  audio: HTMLAudioElement;
  source: MediaElementAudioSourceNode;
  gain: GainNode;
  hls: Hls | null;
};

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private analyser: AnalyserNode | null = null;
  private slotA: Slot | null = null;
  private slotB: Slot | null = null;
  private active: "A" | "B" = "A";
  private crossfadeMs = 4000;
  private volume = 0.85;
  private currentEq: number[] = [...EQ_PRESETS[0].gains];
  private fadeRaf: number | null = null;

  ensure() {
    if (this.ctx) return;
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    const ctx: AudioContext = new Ctx();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;

    let prev: AudioNode = this.master;
    this.filters = EQ_BANDS.map((freq, i) => {
      const f = ctx.createBiquadFilter();
      f.type = i === 0 ? "lowshelf" : i === EQ_BANDS.length - 1 ? "highshelf" : "peaking";
      f.frequency.value = freq;
      f.Q.value = 1.0;
      f.gain.value = this.currentEq[i] ?? 0;
      prev.connect(f);
      prev = f;
      return f;
    });

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    prev.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this.slotA = this.makeSlot();
    this.slotB = this.makeSlot();
  }

  private makeSlot(): Slot {
    const ctx = this.ctx!;
    const audio = new Audio();
    audio.crossOrigin = "anonymous";
    audio.preload = "auto";
    const source = ctx.createMediaElementSource(audio);
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(gain);
    gain.connect(this.master!);
    return { audio, source, gain, hls: null };
  }

  private get activeSlot(): Slot { return (this.active === "A" ? this.slotA : this.slotB)!; }
  private get inactiveSlot(): Slot { return (this.active === "A" ? this.slotB : this.slotA)!; }

  resume() {
    this.ensure();
    if (this.ctx?.state === "suspended") this.ctx.resume();
  }

  getAnalyser() { this.ensure(); return this.analyser!; }

  setVolume(v: number) {
    this.ensure();
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.volume;
  }
  getVolume() { return this.volume; }

  setEqGain(bandIndex: number, gainDb: number) {
    this.ensure();
    this.currentEq[bandIndex] = gainDb;
    const f = this.filters[bandIndex];
    if (f) f.gain.value = gainDb;
  }
  setEqPreset(gains: number[]) { this.ensure(); gains.forEach((g, i) => this.setEqGain(i, g)); }
  getEq() { return [...this.currentEq]; }

  setCrossfadeMs(ms: number) { this.crossfadeMs = Math.max(0, Math.min(12000, ms)); }
  getCrossfadeMs() { return this.crossfadeMs; }

  async playUrl(url: string) {
    this.ensure();
    this.resume();
    const target = this.inactiveSlot;
    if (target.hls) { target.hls.destroy(); target.hls = null; }
    target.audio.pause();
    target.audio.currentTime = 0;
    target.gain.gain.value = 0;

    const isHls = /\.m3u8(\?|$)/i.test(url);
    if (isHls && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      target.hls = hls;
      hls.loadSource(url);
      hls.attachMedia(target.audio);
      await new Promise<void>((res) => { hls.once(Hls.Events.MANIFEST_PARSED, () => res()); });
    } else {
      target.audio.src = url;
    }
    try { await target.audio.play(); } catch (e) { console.warn("play() blocked", e); }
    this.crossfade(target);
  }

  private crossfade(target: Slot) {
    if (this.fadeRaf) cancelAnimationFrame(this.fadeRaf);
    const from = this.activeSlot;
    const to = target;
    const start = performance.now();
    const dur = Math.max(40, this.crossfadeMs);
    const tick = () => {
      const t = Math.min(1, (performance.now() - start) / dur);
      to.gain.gain.value = t;
      from.gain.gain.value = 1 - t;
      if (t < 1) {
        this.fadeRaf = requestAnimationFrame(tick);
      } else {
        from.audio.pause();
        if (from.hls) { from.hls.destroy(); from.hls = null; }
        this.active = this.active === "A" ? "B" : "A";
        this.fadeRaf = null;
      }
    };
    tick();
  }

  pause() { if (!this.ctx) return; this.activeSlot.audio.pause(); }
  async resumePlayback() {
    if (!this.ctx) return;
    this.resume();
    try { await this.activeSlot.audio.play(); } catch (e) { console.warn(e); }
  }
  stop() {
    if (!this.ctx) return;
    [this.slotA, this.slotB].forEach((s) => {
      if (!s) return;
      s.audio.pause(); s.audio.currentTime = 0; s.gain.gain.value = 0;
      if (s.hls) { s.hls.destroy(); s.hls = null; }
    });
  }
  seek(seconds: number) { if (!this.ctx) return; this.activeSlot.audio.currentTime = seconds; }
  getCurrentTime() { if (!this.ctx) return 0; return this.activeSlot.audio.currentTime; }
  getDuration() { if (!this.ctx) return 0; return this.activeSlot.audio.duration || 0; }
  isPlaying() { if (!this.ctx) return false; return !this.activeSlot.audio.paused; }

  onEnded(cb: () => void) {
    const handler = () => { if (this.activeSlot.audio.ended) cb(); };
    [this.slotA, this.slotB].forEach((s) => { if (s) s.audio.addEventListener("ended", handler); });
    return () => {
      [this.slotA, this.slotB].forEach((s) => { if (s) s.audio.removeEventListener("ended", handler); });
    };
  }

  getActiveElement() { this.ensure(); return this.activeSlot.audio; }

  shouldStartCrossfade(): boolean {
    if (!this.ctx) return false;
    const a = this.activeSlot.audio;
    if (!a.duration || isNaN(a.duration)) return false;
    const remaining = a.duration - a.currentTime;
    return remaining * 1000 <= this.crossfadeMs && remaining > 0.2;
  }
}

let _engine: AudioEngine | null = null;
export function getAudioEngine(): AudioEngine {
  if (!_engine) _engine = new AudioEngine();
  return _engine;
}
