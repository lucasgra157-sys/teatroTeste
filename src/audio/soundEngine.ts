import { MUSIC_STYLES } from '../data/catalog';

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private delay: DelayNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private clapBuf: AudioBuffer | null = null;
  private mediaDest: MediaStreamAudioDestinationNode | null = null;
  private timer: number | null = null;
  private nextTime = 0;
  private idx = 0;
  private enabled = true;
  private styleIdx = 0;
  private volume = 0.55;
  private lastWhoosh = 0;

  private makeNoise(ctx: AudioContext, sec: number): AudioBuffer {
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  private makeClap(ctx: AudioContext): AudioBuffer {
    const n = Math.floor(ctx.sampleRate * 2.1);
    const b = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) {
      const t = i / ctx.sampleRate;
      const env = Math.min(1, t / 0.22) * Math.exp(-Math.max(0, t - 1.1) * 2.4);
      const crack = Math.pow(Math.random(), 4);
      d[i] = (Math.random() * 2 - 1) * env * (0.2 + crack * 1.4);
    }
    return b;
  }

  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;

      this.master = ctx.createGain();
      this.master.gain.value = this.enabled ? 0.22 : 0;
      this.master.connect(ctx.destination);

      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = this.volume;
      this.musicBus.connect(this.master);

      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = 0.95;
      this.sfxBus.connect(this.master);

      this.delay = ctx.createDelay(1);
      this.delay.delayTime.value = 0.28;
      const fb = ctx.createGain();
      fb.gain.value = 0.24;
      const wet = ctx.createGain();
      wet.gain.value = 0.2;
      this.delay.connect(fb);
      fb.connect(this.delay);
      this.delay.connect(wet);
      wet.connect(this.musicBus);

      this.noiseBuf = this.makeNoise(ctx, 0.3);
      this.clapBuf = this.makeClap(ctx);
      this.nextTime = ctx.currentTime + 0.12;

      this.timer = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const st = MUSIC_STYLES[this.styleIdx] || MUSIC_STYLES[0];
        const sp = 60 / st.bpm / 2;
        if (this.nextTime < this.ctx.currentTime) {
          this.nextTime = this.ctx.currentTime + 0.05;
        }
        while (this.nextTime < this.ctx.currentTime + 0.5) {
          const note = st.melody[this.idx % st.melody.length];
          if (note) this.scheduleNote(midiToFreq(note), this.nextTime, st);
          if (st.bass) {
            const bass = st.bass[this.idx % st.bass.length];
            if (bass) this.scheduleBass(midiToFreq(bass), this.nextTime, st);
          }
          if (st.perc && this.idx % 2 === 0) {
            this.schedulePerc(this.nextTime, this.idx % 8 === 0);
          }
          this.nextTime += sp;
          this.idx++;
        }
      }, 180);
    } catch {
      // Audio unavailable
    }
  }

  unlock() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended' && this.enabled) {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    this.init();
    if (this.ctx && this.master) {
      if (on && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.master.gain.setTargetAtTime(on ? 0.22 : 0, this.ctx.currentTime, 0.05);
      if (on) this.nextTime = this.ctx.currentTime + 0.1;
    }
  }

  setStyle(idx: number) {
    this.styleIdx = idx;
    this.idx = 0;
    if (this.ctx && this.delay) {
      this.nextTime = this.ctx.currentTime + 0.06;
      const st = MUSIC_STYLES[idx] || MUSIC_STYLES[0];
      this.delay.delayTime.setTargetAtTime(st.echo || 0.28, this.ctx.currentTime, 0.05);
    }
  }

  setVolume(vol: number) {
    this.volume = vol;
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.05);
    }
  }

  getRecordingAudioStream(): MediaStream | null {
    this.unlock();
    if (!this.ctx || !this.master) return null;
    try {
      if (!this.mediaDest) {
        this.mediaDest = this.ctx.createMediaStreamDestination();
        this.master.connect(this.mediaDest);
      }
      return this.mediaDest.stream;
    } catch {
      return null;
    }
  }

  private scheduleNote(freq: number, when: number, st: (typeof MUSIC_STYLES)[number]) {
    if (!this.ctx || !this.musicBus) return;
    const o = this.ctx.createOscillator();
    o.type = st.wave;
    o.frequency.value = freq;
    o.detune.value = (Math.random() - 0.5) * 5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(st.gain, when + st.attack);
    g.gain.exponentialRampToValueAtTime(0.0001, when + st.attack + st.decay);
    o.connect(g);
    g.connect(this.musicBus);
    if (st.echo && this.delay) g.connect(this.delay);
    o.start(when);
    o.stop(when + st.attack + st.decay + 0.08);

    if (st.harmonic) {
      const o2 = this.ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = freq * st.harmonic;
      const g2 = this.ctx.createGain();
      g2.gain.setValueAtTime(0, when);
      g2.gain.linearRampToValueAtTime(st.gain * 0.14, when + 0.006);
      g2.gain.exponentialRampToValueAtTime(0.0001, when + st.decay * 0.65);
      o2.connect(g2);
      g2.connect(this.musicBus);
      o2.start(when);
      o2.stop(when + st.decay);
    }
  }

  private scheduleBass(freq: number, when: number, st: (typeof MUSIC_STYLES)[number]) {
    if (!this.ctx || !this.musicBus) return;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(st.gain * 0.3, when + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.5);
    o.connect(g);
    g.connect(this.musicBus);
    o.start(when);
    o.stop(when + 0.55);
  }

  private schedulePerc(when: number, accent: boolean) {
    if (!this.ctx || !this.musicBus || !this.noiseBuf) return;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = accent ? 'lowpass' : 'highpass';
    bp.frequency.value = accent ? 320 : 6400;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(accent ? 0.1 : 0.04, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + (accent ? 0.11 : 0.04));
    n.connect(bp);
    bp.connect(g);
    g.connect(this.musicBus);
    n.start(when);
    n.stop(when + 0.14);
  }

  pluck(freq = 440, vol = 0.28) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running' || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
    o.connect(g);
    g.connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.4);
  }

  whoosh(down = true) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running' || !this.sfxBus || !this.noiseBuf) return;
    const now = performance.now();
    if (now - this.lastWhoosh < 180) return;
    this.lastWhoosh = now;

    const t = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(down ? 1400 : 420, t);
    bp.frequency.exponentialRampToValueAtTime(down ? 420 : 1800, t + 0.25);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    n.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    n.start(t);
    n.stop(t + 0.3);

    // Subtle playful whistle
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(down ? 740 : 440, t);
    o.frequency.exponentialRampToValueAtTime(down ? 420 : 840, t + 0.24);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0, t);
    og.gain.linearRampToValueAtTime(0.12, t + 0.03);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    o.connect(og);
    og.connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.28);
  }

  jointClick(vol = 0.16) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running' || !this.sfxBus || !this.noiseBuf) return;
    const t = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1600 + Math.random() * 800;
    bp.Q.value = 3.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    n.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    n.start(t);
    n.stop(t + 0.08);
  }

  thump() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running' || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g);
    g.connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.2);
  }

  applause() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running' || !this.sfxBus || !this.clapBuf) return;
    const t = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.clapBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1900;
    bp.Q.value = 0.7;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.42, t);
    g.gain.setValueAtTime(0.42, t + 1.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.0);
    n.connect(bp);
    bp.connect(g);
    g.connect(this.sfxBus);
    n.start(t);
    n.stop(t + 2.1);

    // Cheerful chime arpeggio
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const o = this.ctx!.createOscillator();
      o.type = 'triangle';
      o.frequency.value = freq;
      const og = this.ctx!.createGain();
      og.gain.setValueAtTime(0, t + i * 0.07);
      og.gain.linearRampToValueAtTime(0.18, t + i * 0.07 + 0.02);
      og.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.45);
      o.connect(og);
      og.connect(this.sfxBus!);
      o.start(t + i * 0.07);
      o.stop(t + i * 0.07 + 0.5);
    });
  }
}

export const soundEngine = new SoundEngine();
