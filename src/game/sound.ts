/**
 * Lightweight Web Audio API sound effects synthesizer for playful tactile feedback.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    startDelay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + startDelay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playDiceRoll() {
    // Crisp wooden shaker ticks
    const freqs = [320, 460, 380, 520, 440, 600];
    freqs.forEach((f, i) => {
      this.playTone(f, 0.045, 'triangle', 0.09, i * 0.052);
    });
  }

  playSixRoll() {
    this.playTone(523.25, 0.12, 'triangle', 0.14, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.15, 0.07);
    this.playTone(783.99, 0.2, 'sine', 0.16, 0.14);
  }

  playHop(stepIndex: number) {
    const base = 360 + Math.min(stepIndex, 6) * 42;
    this.playTone(base, 0.085, 'sine', 0.13, 0, base * 1.18);
  }

  playYardExit() {
    this.playTone(340, 0.13, 'triangle', 0.15, 0, 620);
  }

  playCapture() {
    this.playTone(560, 0.14, 'sawtooth', 0.09, 0, 220);
    this.playTone(220, 0.2, 'triangle', 0.14, 0.1, 140);
    this.playTone(680, 0.16, 'sine', 0.12, 0.18, 880);
  }

  playFinishLine() {
    // Sparkling ascending chime when a token reaches home
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.26, 'triangle', 0.14, idx * 0.075);
    });
  }

  playVictoryFanfare() {
    // Festive celebratory major fanfare
    const melody: Array<[number, number, number]> = [
      [523.25, 0.0, 0.16],
      [659.25, 0.12, 0.16],
      [783.99, 0.24, 0.18],
      [1046.5, 0.38, 0.45],
      [783.99, 0.56, 0.16],
      [1046.5, 0.72, 0.65],
    ];
    melody.forEach(([freq, delay, dur]) => {
      this.playTone(freq, dur, 'triangle', 0.15, delay);
      this.playTone(freq * 0.5, dur, 'sine', 0.08, delay);
    });
  }

  playTurnSkip() {
    this.playTone(310, 0.12, 'sine', 0.09, 0, 250);
  }
}

export const soundFX = new SoundEngine();
