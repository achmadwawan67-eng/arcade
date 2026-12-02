// Procedural Web Audio API synthesizer for arcade sound effects

class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      const saved = localStorage.getItem('kinetic_arcade_muted');
      if (saved === 'true') {
        this.muted = true;
      }
    } catch {
      // Ignore storage errors
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(value: boolean): void {
    this.muted = value;
    try {
      localStorage.setItem('kinetic_arcade_muted', String(value));
    } catch {
      // Ignore storage errors
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playClick();
    }
    return this.muted;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.08
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.tone(540, 680, 0.05, 'sine', 0.045);
  }

  public playShoot(): void {
    this.tone(760, 260, 0.075, 'square', 0.035);
  }

  public playHit(): void {
    this.tone(220, 75, 0.11, 'sawtooth', 0.07);
  }

  public playExplosion(): void {
    this.tone(140, 38, 0.24, 'sawtooth', 0.09);
  }

  public playPickup(): void {
    this.tone(520, 1040, 0.14, 'triangle', 0.07);
  }

  public playEat(): void {
    this.tone(440, 720, 0.09, 'triangle', 0.065);
  }

  public playBonus(): void {
    this.tone(660, 1320, 0.18, 'sine', 0.08);
  }

  public playMerge(value = 4): void {
    const base = Math.min(880, 260 + Math.log2(Math.max(2, value)) * 48);
    this.tone(base, base * 1.25, 0.09, 'triangle', 0.06);
  }

  public playFlip(): void {
    this.tone(380, 500, 0.055, 'sine', 0.04);
  }

  public playMatch(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    this.tone(523.25, 659.25, 0.11, 'triangle', 0.06);
    setTimeout(() => this.tone(783.99, 1046.5, 0.14, 'triangle', 0.06), 70);
  }

  public playMismatch(): void {
    this.tone(240, 170, 0.14, 'sine', 0.05);
  }

  public playGameOver(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    this.tone(392, 311, 0.16, 'triangle', 0.07);
    setTimeout(() => this.tone(311, 220, 0.26, 'triangle', 0.07), 140);
  }

  public playVictory(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    this.tone(523.25, 523.25, 0.1, 'triangle', 0.07);
    setTimeout(() => this.tone(659.25, 659.25, 0.1, 'triangle', 0.07), 90);
    setTimeout(() => this.tone(783.99, 1046.5, 0.22, 'triangle', 0.08), 180);
  }
}

export const arcadeAudio = new ArcadeAudio();
