import type { RarityTierId } from '../data/langleyQuestions';

interface ToneStep {
  freq: number;
  endFreq?: number;
  durationSec: number;
  type?: OscillatorType;
  gainPeak?: number;
  delaySec?: number;
}

class SoundController {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (
      typeof navigator !== 'undefined' &&
      'userActivation' in navigator &&
      navigator.userActivation &&
      !navigator.userActivation.hasBeenActive
    ) {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'square',
    gainPeak = 0.08,
    delaySec = 0,
    endFreq?: number,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (typeof endFreq === 'number' && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, endFreq),
        now + Math.max(0.02, durationSec * 0.9),
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.025);
  }

  private playSequence(steps: ToneStep[]): void {
    for (const step of steps) {
      this.playTone(
        step.freq,
        step.durationSec,
        step.type ?? 'triangle',
        step.gainPeak ?? 0.07,
        step.delaySec ?? 0,
        step.endFreq,
      );
    }
  }

  // --- UI Interactions ---

  public playClick(): void {
    this.playTone(620, 0.045, 'triangle', 0.045, 0, 820);
  }

  public playToggle(active = true): void {
    if (active) {
      this.playSequence([
        { freq: 523.25, durationSec: 0.05, type: 'triangle', gainPeak: 0.045, delaySec: 0 },
        { freq: 698.46, durationSec: 0.07, type: 'triangle', gainPeak: 0.05, delaySec: 0.04 },
      ]);
    } else {
      this.playSequence([
        { freq: 622.25, durationSec: 0.05, type: 'triangle', gainPeak: 0.04, delaySec: 0 },
        { freq: 440, durationSec: 0.07, type: 'triangle', gainPeak: 0.04, delaySec: 0.04 },
      ]);
    }
  }

  public playModalOpen(): void {
    this.playSequence([
      { freq: 440, durationSec: 0.07, type: 'sine', gainPeak: 0.045, delaySec: 0 },
      { freq: 587.33, durationSec: 0.1, type: 'triangle', gainPeak: 0.05, delaySec: 0.045 },
    ]);
  }

  public playModalClose(): void {
    this.playSequence([
      { freq: 587.33, durationSec: 0.06, type: 'triangle', gainPeak: 0.04, delaySec: 0 },
      { freq: 392.0, durationSec: 0.09, type: 'sine', gainPeak: 0.04, delaySec: 0.04 },
    ]);
  }

  public playCopy(): void {
    this.playSequence([
      { freq: 783.99, durationSec: 0.06, type: 'triangle', gainPeak: 0.05, delaySec: 0 },
      { freq: 1046.5, durationSec: 0.12, type: 'sine', gainPeak: 0.06, delaySec: 0.05 },
    ]);
  }

  public playPause(): void {
    this.playSequence([
      { freq: 523.25, durationSec: 0.07, type: 'triangle', gainPeak: 0.05, delaySec: 0 },
      { freq: 392.0, durationSec: 0.11, type: 'triangle', gainPeak: 0.05, delaySec: 0.055 },
    ]);
  }

  public playResume(): void {
    this.playSequence([
      { freq: 392.0, durationSec: 0.07, type: 'triangle', gainPeak: 0.05, delaySec: 0 },
      { freq: 523.25, durationSec: 0.11, type: 'triangle', gainPeak: 0.055, delaySec: 0.055 },
    ]);
  }

  public playNextPrompt(): void {
    this.playTone(340, 0.08, 'sine', 0.05, 0, 560);
  }

  // --- Gameplay Start & Countdown ---

  public playStart(): void {
    this.playSequence([
      { freq: 330, durationSec: 0.09, type: 'square', gainPeak: 0.055, delaySec: 0 },
      { freq: 440, durationSec: 0.09, type: 'square', gainPeak: 0.055, delaySec: 0.07 },
      { freq: 659.25, durationSec: 0.18, type: 'triangle', gainPeak: 0.075, delaySec: 0.14 },
    ]);
  }

  public playTickUrgent(): void {
    this.playTone(540, 0.055, 'triangle', 0.045, 0, 480);
  }

  // --- Correct & Incorrect Answers ---

  public playInvalid(): void {
    this.playSequence([
      { freq: 185, endFreq: 145, durationSec: 0.1, type: 'sawtooth', gainPeak: 0.05, delaySec: 0 },
      { freq: 145, endFreq: 110, durationSec: 0.14, type: 'sawtooth', gainPeak: 0.045, delaySec: 0.085 },
    ]);
  }

  public playSkip(): void {
    this.playTone(330, 0.12, 'sine', 0.045, 0, 210);
  }

  public playTimeout(): void {
    this.playSequence([
      { freq: 311.13, durationSec: 0.1, type: 'triangle', gainPeak: 0.055, delaySec: 0 },
      { freq: 246.94, durationSec: 0.12, type: 'triangle', gainPeak: 0.05, delaySec: 0.09 },
      { freq: 196.0, durationSec: 0.2, type: 'sine', gainPeak: 0.05, delaySec: 0.18 },
    ]);
  }

  public playCorrect(tier: RarityTierId = 'schooler'): void {
    this.playTierReveal(tier);
  }

  public playTierReveal(tier: RarityTierId): void {
    const scales: Record<RarityTierId, number[]> = {
      plankton: [293.66, 349.23],
      too_clever: [329.63, 415.3],
      schooler: [392.0, 493.88, 587.33],
      rare: [440.0, 554.37, 659.25],
      deep_cut: [493.88, 622.25, 739.99, 987.77],
      saxillio: [523.25, 659.25, 783.99, 1046.5, 1318.5],
    };
    const notes = scales[tier];
    notes.forEach((freq, idx) => {
      const isLast = idx === notes.length - 1;
      this.playTone(
        freq,
        isLast ? 0.26 : 0.1,
        tier === 'saxillio' && isLast ? 'sine' : 'triangle',
        tier === 'saxillio' ? 0.08 : 0.07,
        idx * 0.068,
      );
    });
    if (tier === 'deep_cut' || tier === 'saxillio') {
      this.playTone(notes[0] / 2, 0.28, 'sine', 0.04, 0.04);
    }
  }

  // --- Dive Milestones & Completion ---

  public playMilestone(stratumMinMeters: number): void {
    const depthTier = Math.max(0, Math.min(7, Math.floor(stratumMinMeters / 1000)));
    const baseFreq = 261.63 + depthTier * 36;
    const delayBase = 0.24;
    this.playSequence([
      {
        freq: baseFreq,
        durationSec: 0.16,
        type: 'sine',
        gainPeak: 0.055,
        delaySec: delayBase,
      },
      {
        freq: baseFreq * 1.5,
        durationSec: 0.28,
        type: 'triangle',
        gainPeak: 0.065,
        delaySec: delayBase + 0.09,
      },
    ]);
  }

  public playBestDepth(): void {
    this.playSequence([
      { freq: 587.33, durationSec: 0.09, type: 'triangle', gainPeak: 0.055, delaySec: 0.34 },
      { freq: 880.0, durationSec: 0.24, type: 'sine', gainPeak: 0.065, delaySec: 0.42 },
    ]);
  }

  public playComplete(): void {
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((freq, idx) => {
      this.playTone(
        freq,
        idx === notes.length - 1 ? 0.38 : 0.12,
        idx === notes.length - 1 ? 'sine' : 'triangle',
        0.075,
        idx * 0.08,
      );
    });
  }
}

export const soundFX = new SoundController();
