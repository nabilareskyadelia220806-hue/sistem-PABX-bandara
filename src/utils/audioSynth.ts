class ProceduralAudioSynth {
  private ctx: AudioContext | null = null;
  public enabled = false;

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playTone(freq: number, duration = 0.12, gainVal = 0.04, type: OscillatorType = 'sine') {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playDialBeep() {
    this.playTone(440, 0.09, 0.035, 'sine');
    setTimeout(() => this.playTone(587.33, 0.09, 0.035, 'sine'), 80);
  }

  public playRingPulse() {
    this.playTone(425, 0.18, 0.03, 'triangle');
    setTimeout(() => this.playTone(425, 0.18, 0.03, 'triangle'), 220);
  }

  public playConnectedChime() {
    this.playTone(523.25, 0.12, 0.04, 'sine');
    setTimeout(() => this.playTone(659.25, 0.16, 0.04, 'sine'), 100);
  }

  public playFailoverAlert() {
    this.playTone(310, 0.18, 0.05, 'sawtooth');
    setTimeout(() => this.playTone(260, 0.22, 0.05, 'sawtooth'), 190);
    setTimeout(() => this.playTone(520, 0.22, 0.04, 'sine'), 420);
  }
}

export const audioSynth = new ProceduralAudioSynth();
