import { SoundMaterial } from './blocks';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  private noiseBuffer: AudioBuffer | null = null;
  private lastStepTime = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const sr = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, sr * 0.5, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }
    return this.ctx;
  }

  public setMuted(m: boolean) {
    this.muted = m;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  private playFilteredNoise(filterFreq: number, q: number, duration: number, volume: number) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration);
  }

  public playHit(mat: SoundMaterial) {
    if (mat === 'stone') {
      this.playTone(320 + Math.random() * 60, 180, 0.06, 'triangle', 0.08);
    } else if (mat === 'wood') {
      this.playTone(170 + Math.random() * 30, 95, 0.07, 'square', 0.05);
    } else if (mat === 'glass') {
      this.playTone(1200 + Math.random() * 200, 900, 0.05, 'sine', 0.07);
    } else {
      this.playFilteredNoise(mat === 'sand' ? 1800 : 850, 1.5, 0.06, 0.08);
    }
  }

  public playBreak(mat: SoundMaterial) {
    if (mat === 'stone') {
      this.playTone(220, 75, 0.14, 'square', 0.11);
      this.playFilteredNoise(600, 1.2, 0.12, 0.14);
    } else if (mat === 'wood') {
      this.playTone(180, 65, 0.13, 'triangle', 0.14);
      this.playFilteredNoise(500, 1.4, 0.1, 0.1);
    } else if (mat === 'glass') {
      this.playTone(1650, 750, 0.14, 'sine', 0.12);
      this.playFilteredNoise(3600, 2.5, 0.14, 0.16);
    } else {
      this.playFilteredNoise(mat === 'sand' ? 2100 : 950, 1.0, 0.14, 0.16);
      this.playTone(140, 70, 0.1, 'sine', 0.08);
    }
  }

  public playPlace(mat: SoundMaterial) {
    if (mat === 'stone') {
      this.playTone(190, 130, 0.08, 'triangle', 0.12);
    } else if (mat === 'wood') {
      this.playTone(240, 140, 0.08, 'triangle', 0.12);
    } else {
      this.playFilteredNoise(750, 1.4, 0.07, 0.12);
    }
  }

  public playStep(mat: SoundMaterial) {
    const now = performance.now();
    if (now - this.lastStepTime < 260) return;
    this.lastStepTime = now;
    const freq = mat === 'stone' ? 500 : mat === 'wood' ? 680 : 1100;
    this.playFilteredNoise(freq + Math.random() * 180, 2.0, 0.045, 0.05);
  }

  public playJump() {
    this.playTone(170, 320, 0.09, 'sine', 0.08);
  }

  public playSplash() {
    this.playFilteredNoise(1100, 0.7, 0.22, 0.15);
  }

  public playAttack() {
    this.playFilteredNoise(1500, 1.8, 0.09, 0.11);
    this.playTone(300, 120, 0.08, 'sawtooth', 0.06);
  }

  public playHurt() {
    this.playTone(210, 85, 0.16, 'sawtooth', 0.13);
  }

  public playPickup() {
    this.playTone(540, 880, 0.07, 'sine', 0.09);
  }

  public playInventoryToggle() {
    this.playTone(340, 440, 0.05, 'triangle', 0.06);
  }

  public playCreeperHiss() {
    this.playFilteredNoise(3200, 2.2, 0.45, 0.16);
  }

  public playExplosion() {
    this.playTone(110, 28, 0.48, 'sawtooth', 0.24);
    this.playFilteredNoise(380, 0.6, 0.5, 0.26);
  }

  public playAmbientChime(isNight: boolean) {
    const notes = isNight ? [220, 261.6, 329.6, 392] : [261.6, 329.6, 392, 523.25];
    const f = notes[Math.floor(Math.random() * notes.length)];
    this.playTone(f, f * 0.995, 1.4, 'sine', 0.028);
  }

  public playThunder() {
    this.playTone(95, 24, 0.95, 'sawtooth', 0.22);
    this.playFilteredNoise(240, 0.5, 0.9, 0.24);
  }

  public playBowShoot() {
    this.playTone(380, 140, 0.12, 'triangle', 0.11);
    this.playFilteredNoise(2200, 1.6, 0.08, 0.09);
  }

  public playSplashPotion() {
    this.playTone(1500, 720, 0.12, 'sine', 0.1);
    this.playFilteredNoise(3200, 2.0, 0.15, 0.14);
  }

  public playAnvilUse() {
    this.playTone(860, 420, 0.18, 'square', 0.11);
    this.playTone(1240, 880, 0.22, 'sine', 0.09);
  }

  public playFishingCast() {
    this.playFilteredNoise(1400, 1.2, 0.14, 0.1);
    this.playTone(420, 240, 0.09, 'sine', 0.07);
  }

  public playLeverClick() {
    this.playTone(580, 420, 0.045, 'square', 0.08);
  }

  public playEat() {
    this.playFilteredNoise(900 + Math.random() * 250, 1.8, 0.07, 0.11);
    this.playTone(220, 160, 0.05, 'triangle', 0.06);
  }
}

export const sound = new SoundEngine();
