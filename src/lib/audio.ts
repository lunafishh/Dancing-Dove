class AudioEngine {
  private ctx: AudioContext | null = null;
  private bufferCache = new Map<string, AudioBuffer>();

  public getContext(): AudioContext | null {
    return this.ensureContext();
  }

  public getOutputLatency(): number {
    const ctx = this.ctx as (AudioContext & { outputLatency?: number; baseLatency?: number }) | null;
    if (!ctx) return 0;
    const base = typeof ctx.baseLatency === 'number' && Number.isFinite(ctx.baseLatency) ? ctx.baseLatency : 0;
    const out = typeof ctx.outputLatency === 'number' && Number.isFinite(ctx.outputLatency) ? ctx.outputLatency : 0;
    // Clamp to reasonable hardware latency range (0..180ms)
    return Math.max(0, Math.min(0.18, base + out));
  }

  public async loadAudioBuffer(url: string): Promise<AudioBuffer> {
    const cached = this.bufferCache.get(url);
    if (cached) return cached;

    const ctx = this.ensureContext();
    if (!ctx) {
      throw new Error('AudioContext indisponible');
    }

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Échec chargement audio (${res.status})`);
    }
    const arr = await res.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr.slice(0));
    this.bufferCache.set(url, decoded);
    return decoded;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public playHit(judgment: 'parfait' | 'bien', volume: number, combo = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0) return;

    const now = ctx.currentTime;
    const gainLevel = Math.min(0.45, Math.max(0.02, volume * 0.34));
    const comboLift = Math.min(180, combo * 4);

    if (judgment === 'parfait') {
      // Crisp bright click + warm harmonic chime
      const oscMain = ctx.createOscillator();
      const oscHarm = ctx.createOscillator();
      const gain = ctx.createGain();
      const harmGain = ctx.createGain();

      oscMain.type = 'triangle';
      oscMain.frequency.setValueAtTime(640 + comboLift, now);
      oscMain.frequency.exponentialRampToValueAtTime(320 + comboLift * 0.5, now + 0.085);

      oscHarm.type = 'sine';
      oscHarm.frequency.setValueAtTime(1280 + comboLift * 1.1, now);
      oscHarm.frequency.exponentialRampToValueAtTime(880 + comboLift * 0.7, now + 0.09);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainLevel, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

      harmGain.gain.setValueAtTime(0.0001, now);
      harmGain.gain.linearRampToValueAtTime(gainLevel * 0.45, now + 0.004);
      harmGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

      oscMain.connect(gain);
      oscHarm.connect(harmGain);
      gain.connect(ctx.destination);
      harmGain.connect(ctx.destination);

      oscMain.start(now);
      oscHarm.start(now);
      oscMain.stop(now + 0.13);
      oscHarm.stop(now + 0.11);
    } else {
      // Softer wooden click for Bien
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(480 + comboLift * 0.4, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.075);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainLevel * 0.75, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.105);
    }
  }

  public playMiss(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0) return;

    const now = ctx.currentTime;
    const gainLevel = Math.min(0.28, Math.max(0.02, volume * 0.22));

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(98, now + 0.15);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playMetronome(isDownbeat: boolean, volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0) return;

    const now = ctx.currentTime;
    const gainLevel = Math.min(0.22, Math.max(0.015, volume * 0.16));

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isDownbeat ? 980 : 720, now);
    osc.frequency.exponentialRampToValueAtTime(isDownbeat ? 560 : 420, now + 0.035);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isDownbeat ? gainLevel : gainLevel * 0.65, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playEditorTick(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(820, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.18, volume * 0.15), now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playFinish(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    const gainLevel = Math.min(0.22, volume * 0.18);

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(gainLevel, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  public playMenuHover(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0 || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.025);

    const level = Math.min(0.045, Math.max(0.008, volume * 0.04));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(level, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.038);
  }

  public playMenuSelect(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0) return;

    const now = ctx.currentTime;
    const freqs = [523.25, 783.99];
    const level = Math.min(0.14, Math.max(0.02, volume * 0.12));

    freqs.forEach((f, idx) => {
      const start = now + idx * 0.04;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(level * (idx === 0 ? 0.7 : 1), start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.12);
    });
  }
}

export const audioEngine = new AudioEngine();
