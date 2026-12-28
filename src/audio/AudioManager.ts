export type SfxName =
  | 'tick'
  | 'tick_soft'
  | 'coin'
  | 'coin_big'
  | 'fling'
  | 'land'
  | 'upgrade'
  | 'level_up'
  | 'tap';

const SFX_FILES: SfxName[] = [
  'tick',
  'tick_soft',
  'coin',
  'coin_big',
  'fling',
  'land',
  'upgrade',
  'level_up',
  'tap'
];

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private unlocked = false;
  private loading = false;
  private musicVolume = 0.4;
  private sfxVolume = 0.75;

  private musicSource: AudioBufferSourceNode | null = null;
  private musicGain: GainNode | null = null;
  private whooshSource: AudioBufferSourceNode | null = null;
  private whooshGain: GainNode | null = null;
  private motorSource: AudioBufferSourceNode | null = null;
  private motorGain: GainNode | null = null;

  private activeCoinCount = 0;
  private readonly maxConcurrentCoins = 4;
  private lastTickTime = 0;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureMasterBus(): GainNode | null {
    if (!this.ctx) return null;
    if (this.masterGain && this.compressor) return this.masterGain;
    try {
      const master = this.ctx.createGain();
      master.gain.setValueAtTime(0.28, this.ctx.currentTime);

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-10, this.ctx.currentTime);
      comp.knee.setValueAtTime(18, this.ctx.currentTime);
      comp.ratio.setValueAtTime(3.5, this.ctx.currentTime);
      comp.attack.setValueAtTime(0.008, this.ctx.currentTime);
      comp.release.setValueAtTime(0.16, this.ctx.currentTime);

      master.connect(comp);
      comp.connect(this.ctx.destination);

      this.masterGain = master;
      this.compressor = comp;
      return master;
    } catch {
      return null;
    }
  }

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;
    try {
      const length = Math.floor(this.ctx.sampleRate * 0.25);
      const buf = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
      return buf;
    } catch {
      return null;
    }
  }

  setVolumes(music: number, sfx: number): void {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.16, now, 0.08);
      }
      if (this.sfxVolume <= 0.001) {
        if (this.whooshGain) {
          this.whooshGain.gain.setTargetAtTime(0, now, 0.06);
        }
        if (this.motorGain) {
          this.motorGain.gain.setTargetAtTime(0, now, 0.06);
        }
      }
    } catch {
      // Safe guard if context is closed or invalid
    }
  }

  unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.ensureMasterBus();
      }
      this.unlocked = true;

      if (this.ctx.state === 'suspended') {
        void this.ctx
          .resume()
          .then(() => {
            this.startLoops();
          })
          .catch(() => {
            // Browser blocked resume until another user gesture
          });
      } else if (this.ctx.state === 'running') {
        this.startLoops();
      }

      if (!this.loading && this.buffers.size === 0) {
        void this.preloadAll();
      }
    } catch {
      // Audio unavailable
    }
  }

  private async preloadAll(): Promise<void> {
    if (this.loading || !this.ctx) return;
    this.loading = true;
    const allNames = [...SFX_FILES, 'music_loop', 'whoosh_loop', 'motor_loop'];
    await Promise.all(
      allNames.map(async (name) => {
        try {
          const res = await fetch(`./assets/audio/${name}.mp3`);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          if (!this.ctx) return;
          const decoded = await this.ctx.decodeAudioData(arr);
          this.buffers.set(name, decoded);
        } catch {
          // Ignore individual audio failures gracefully; synth fallbacks handle SFX
        }
      })
    );
    this.loading = false;
    this.startLoops();
  }

  private startLoops(): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const out = this.ensureMasterBus();
    if (!out) return;
    const now = this.ctx.currentTime;

    try {
      const musicBuf = this.buffers.get('music_loop');
      if (musicBuf && !this.musicSource) {
        const src = this.ctx.createBufferSource();
        src.buffer = musicBuf;
        src.loop = true;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.setTargetAtTime(this.musicVolume * 0.16, now, 0.12);
        src.connect(g).connect(out);
        src.start(now);
        this.musicSource = src;
        this.musicGain = g;
      }

      const whooshBuf = this.buffers.get('whoosh_loop');
      if (whooshBuf && !this.whooshSource) {
        const src = this.ctx.createBufferSource();
        src.buffer = whooshBuf;
        src.loop = true;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, now);
        src.connect(g).connect(out);
        src.start(now);
        this.whooshSource = src;
        this.whooshGain = g;
      }

      const motorBuf = this.buffers.get('motor_loop');
      if (motorBuf && !this.motorSource) {
        const src = this.ctx.createBufferSource();
        src.buffer = motorBuf;
        src.loop = true;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0, now);
        src.connect(g).connect(out);
        src.start(now);
        this.motorSource = src;
        this.motorGain = g;
      }
    } catch {
      // Safe guard if audio node startup fails
    }
  }

  play(name: SfxName, pitch = 1, gainScale = 1): void {
    if (!this.unlocked || !this.ctx || this.sfxVolume <= 0.001) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => this.startLoops()).catch(() => {});
      return;
    }

    const isCoin = name === 'coin' || name === 'coin_big';
    if (isCoin && this.activeCoinCount >= this.maxConcurrentCoins) {
      return;
    }

    const now = this.ctx.currentTime;
    if ((name === 'tick' || name === 'tick_soft') && now - this.lastTickTime < 0.045) {
      return;
    }
    if (name === 'tick' || name === 'tick_soft') {
      this.lastTickTime = now;
    }

    const out = this.ensureMasterBus();
    if (!out) return;

    const buf = this.buffers.get(name);
    if (buf) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = Math.max(0.25, Math.min(4, pitch));
        const g = this.ctx.createGain();
        const peak = Math.min(0.42, Math.max(0.001, this.sfxVolume * gainScale * 0.45));
        g.gain.setValueAtTime(peak, now);
        src.connect(g).connect(out);

        if (isCoin) {
          this.activeCoinCount++;
          src.onended = () => {
            this.activeCoinCount = Math.max(0, this.activeCoinCount - 1);
          };
        }

        src.start(now);
        return;
      } catch {
        // Fall through to synthesized fallback
      }
    }

    this.playSynthFallback(name, pitch, gainScale);
  }

  private playSynthFallback(name: SfxName, pitch = 1, gainScale = 1): void {
    if (!this.ctx || this.sfxVolume <= 0.001) return;
    const out = this.ensureMasterBus();
    if (!out) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const p = Math.max(0.5, Math.min(2.2, pitch));
    const vol = Math.min(0.35, Math.max(0.015, this.sfxVolume * gainScale * 0.42));

    const playTone = (
      type: OscillatorType,
      freqStart: number,
      freqEnd: number,
      delay: number,
      dur: number,
      level: number
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t0 = now + delay;
      const t1 = t0 + dur;
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freqStart * p), t0);
      if (Math.abs(freqEnd - freqStart) > 0.5) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd * p), t1);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(Math.max(0.0002, level * vol), t0 + Math.min(0.008, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, t1);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t1 + 0.01);
    };

    try {
      switch (name) {
        case 'tick':
          playTone('triangle', 740, 310, 0, 0.036, 0.16);
          playTone('sine', 1220, 680, 0, 0.018, 0.06);
          break;

        case 'tick_soft':
          playTone('sine', 520, 260, 0, 0.028, 0.09);
          break;

        case 'tap':
          playTone('sine', 560, 290, 0, 0.032, 0.14);
          break;

        case 'land':
          playTone('sine', 165, 58, 0, 0.11, 0.22);
          playTone('triangle', 120, 72, 0, 0.06, 0.08);
          break;

        case 'fling': {
          playTone('sine', 260, 760, 0, 0.13, 0.12);
          const nBuf = this.getNoiseBuffer();
          if (nBuf) {
            const n = ctx.createBufferSource();
            n.buffer = nBuf;
            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.Q.value = 1.6;
            bp.frequency.setValueAtTime(520 * p, now);
            bp.frequency.exponentialRampToValueAtTime(1900 * p, now + 0.14);
            const g = ctx.createGain();
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.09 * vol, now + 0.025);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
            n.connect(bp).connect(g).connect(out);
            n.start(now);
            n.stop(now + 0.17);
          }
          break;
        }

        case 'coin': {
          this.activeCoinCount++;
          playTone('sine', 988, 988, 0, 0.09, 0.14);
          playTone('triangle', 1318, 1318, 0.045, 0.16, 0.12);
          window.setTimeout(() => {
            this.activeCoinCount = Math.max(0, this.activeCoinCount - 1);
          }, 220);
          break;
        }

        case 'coin_big': {
          this.activeCoinCount++;
          playTone('sine', 1046, 1046, 0, 0.11, 0.14);
          playTone('triangle', 1318, 1318, 0.055, 0.14, 0.13);
          playTone('sine', 1568, 1568, 0.11, 0.24, 0.15);
          window.setTimeout(() => {
            this.activeCoinCount = Math.max(0, this.activeCoinCount - 1);
          }, 360);
          break;
        }

        case 'upgrade':
          playTone('triangle', 659, 659, 0, 0.1, 0.16);
          playTone('sine', 988, 1046, 0.065, 0.2, 0.16);
          break;

        case 'level_up':
          playTone('triangle', 523.25, 523.25, 0, 0.12, 0.15);
          playTone('triangle', 659.25, 659.25, 0.075, 0.14, 0.15);
          playTone('triangle', 783.99, 783.99, 0.15, 0.18, 0.16);
          playTone('sine', 1046.5, 1046.5, 0.23, 0.34, 0.18);
          break;
      }
    } catch {
      // Safe guard if synth node fails
    }
  }

  updateLoops(doorSpeedRadPerSec: number, motorActive: boolean): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (
      (this.buffers.has('music_loop') && !this.musicSource) ||
      (this.buffers.has('whoosh_loop') && !this.whooshSource) ||
      (this.buffers.has('motor_loop') && !this.motorSource)
    ) {
      this.startLoops();
    }

    try {
      const now = this.ctx.currentTime;
      const absSpeed = Math.abs(doorSpeedRadPerSec);

      if (this.whooshGain && this.whooshSource) {
        const targetGain =
          Math.min(1, Math.max(0, (absSpeed - 0.6) / 6.5)) * this.sfxVolume * 0.16;
        const targetRate = 0.75 + Math.min(1.6, absSpeed * 0.14);
        this.whooshGain.gain.setTargetAtTime(targetGain, now, 0.08);
        this.whooshSource.playbackRate.setTargetAtTime(targetRate, now, 0.08);
      }

      if (this.motorGain && this.motorSource) {
        const targetGain = motorActive ? this.sfxVolume * 0.065 : 0;
        const targetRate = 0.85 + Math.min(0.6, absSpeed * 0.06);
        this.motorGain.gain.setTargetAtTime(targetGain, now, 0.12);
        this.motorSource.playbackRate.setTargetAtTime(targetRate, now, 0.12);
      }
    } catch {
      // Safe guard against audio parameter errors
    }
  }
}
