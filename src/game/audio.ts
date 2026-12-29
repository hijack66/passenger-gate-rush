// Gate Rush audio — shared NMB airport sound family (from Luggage Rush) + passenger SFX.
// Pure Web Audio API Engine: Modern Minimal Ambient Airport Music,
// Authentic Airport PA Announcement Chimes, Conveyor Hum & Luggage Physics SFX.

type LanguageCode = 'en';
const PA_GAMEPLAY = [
  'Attention please. Passengers are kindly reminded to proceed to their departure gate.',
  'This is a boarding call. Please have your boarding pass ready.',
  'Ladies and gentlemen, please check the departures board for your gate.',
  'Final call for all passengers. Please proceed to your gate immediately.',
];
const PA_DELAYED = 'Attention please. Flight {flight} is now boarding.';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private beltGain: GainNode | null = null;
  private beltNode: AudioBufferSourceNode | null = null;
  private sfxEnabled = true;
  private musicEnabled = true;
  private musicPlaying = false;
  private beltRunning = false;
  private musicMode: 'ambient' | 'gameplay' = 'ambient';
  private musicTimer: number | null = null;
  private chimeTimer: number | null = null;
  private ambientChimeTimer: number | null = null;
  private chordIdx = 0;
  private lastBounceAt = 0;
  private paIdx = 0;

  public setLanguage(_lang: LanguageCode): void {
    // Reserved for future i18n expansion
  }

  public configure(sfxEnabled: boolean, musicEnabled: boolean): void {
    this.sfxEnabled = sfxEnabled;
    this.musicEnabled = musicEnabled;
    if (!sfxEnabled) {
      this.cancelSpeech();
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(sfxEnabled ? 0.6 : 0, this.ctx.currentTime, 0.04);
    }
    if (this.beltGain && this.ctx) {
      this.beltGain.gain.setTargetAtTime(
        sfxEnabled && this.beltRunning ? 0.035 : 0,
        this.ctx.currentTime,
        0.16,
      );
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        musicEnabled ? (this.musicMode === 'gameplay' ? 0.16 : 0.11) : 0,
        this.ctx.currentTime,
        0.15,
      );
    }
    if (musicEnabled && this.ctx && !this.musicPlaying) {
      this.startAmbientLoop();
    } else if (!musicEnabled && this.musicPlaying) {
      this.stopAmbientLoop();
    }
  }

  private cancelSpeech(): void {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* noop */
    }
  }

  private speakPA(text: string, rate = 0.94, pitch = 0.96, volume = 0.7): void {
    if (!this.sfxEnabled) return;
    try {
      const synth = window.speechSynthesis;
      if (!synth) return;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = rate;
      utter.pitch = pitch;
      utter.volume = volume;
      synth.speak(utter);
    } catch {
      /* noop */
    }
  }

  public unlock(): void {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.6 : 0;
      this.sfxGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled
        ? this.musicMode === 'gameplay'
          ? 0.16
          : 0.11
        : 0;
      this.musicGain.connect(this.ctx.destination);

      this.beltGain = this.ctx.createGain();
      this.beltGain.gain.value = 0;
      this.beltGain.connect(this.ctx.destination);
      this.initBeltNoise();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicEnabled && !this.musicPlaying) {
      this.startAmbientLoop();
    }
    if (this.ambientChimeTimer === null) {
      // Occasional soft ambient airport announcement chimes on Main Menu & Airport Map
      this.ambientChimeTimer = window.setInterval(() => {
        if (!this.beltRunning && this.sfxEnabled && this.ctx?.state === 'running') {
          this.playAirportChime(Math.random() > 0.5 ? 0 : 1, 0.16);
        }
      }, 24000);
    }
  }

  private initBeltNoise(): void {
    if (!this.ctx || !this.beltGain || this.beltNode) return;
    // Soft looping low-passed mechanical conveyor belt ambience
    const dur = 2.0;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 2.8;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    src.connect(filter);
    filter.connect(this.beltGain);
    src.start();
    this.beltNode = src;
  }

  public setBeltRunning(running: boolean): void {
    this.beltRunning = running;
    if (this.beltGain && this.ctx) {
      this.beltGain.gain.setTargetAtTime(
        this.sfxEnabled && running ? 0.035 : 0,
        this.ctx.currentTime,
        0.22,
      );
    }
    // Schedule tasteful periodic airport PA chimes + voice announcements during active gameplay
    if (running && this.chimeTimer === null) {
      this.chimeTimer = window.setInterval(() => {
        if (this.beltRunning && this.sfxEnabled && this.ctx?.state === 'running') {
          this.playAirportChime(0, 0.22);
          const lines = PA_GAMEPLAY;
          if (lines.length > 0) {
            const line = lines[this.paIdx % lines.length];
            this.paIdx++;
            window.setTimeout(() => {
              if (this.beltRunning && this.sfxEnabled) {
                this.speakPA(line, 0.94, 0.98, 0.42);
              }
            }, 950);
          }
        }
      }, 30000);
    } else if (!running && this.chimeTimer !== null) {
      window.clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
  }

  public setMusicMode(mode: 'ambient' | 'gameplay'): void {
    this.musicMode = mode;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(
        this.musicEnabled ? (mode === 'gameplay' ? 0.16 : 0.11) : 0,
        this.ctx.currentTime,
        0.2,
      );
    }
  }

  // Modern, minimal, warm ambient airport music loop (soft Rhodes/pad chords + subtle pulse)
  private startAmbientLoop(): void {
    if (this.musicPlaying || !this.ctx || !this.musicGain) return;
    this.musicPlaying = true;

    const chords: number[][] = [
      [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
      [110.0, 164.81, 196.0, 246.94, 261.63],  // Am9
      [174.61, 220.0, 261.63, 329.63, 392.0],  // Fmaj9
      [146.83, 196.0, 246.94, 293.66, 329.63], // G6/D
    ];

    const playChord = () => {
      if (!this.musicPlaying || !this.ctx || !this.musicGain) return;
      if (this.musicEnabled && this.ctx.state === 'running') {
        const now = this.ctx.currentTime;
        const chord = chords[this.chordIdx % chords.length];
        const dur = this.musicMode === 'gameplay' ? 3.4 : 4.2;

        chord.forEach((freq, i) => {
          this.playWarmPad(freq, now + i * 0.06, dur, i === 0 ? 0.16 : 0.07);
        });

        // Subtle minimal glass/electric-piano sparkle note in gameplay mode
        if (this.musicMode === 'gameplay') {
          const sparkle = chord[2 + (this.chordIdx % 3)] * 2;
          this.playSoftRhodes(sparkle, now + 0.8, 0.065);
          this.playSoftRhodes(chord[3] * 2, now + 1.85, 0.045);
        } else {
          this.playSoftRhodes(chord[4] * 2, now + 1.4, 0.038);
        }
      }

      this.chordIdx++;
      const waitMs = this.musicMode === 'gameplay' ? 3200 : 4000;
      this.musicTimer = window.setTimeout(playChord, waitMs);
    };

    playChord();
  }

  private stopAmbientLoop(): void {
    this.musicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playWarmPad(freq: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.003, time); // gentle chorus warmth

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(this.musicMode === 'gameplay' ? 780 : 540, time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.85);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + dur + 0.05);
    osc2.stop(time + dur + 0.05);
  }

  private playSoftRhodes(freq: number, time: number, vol: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 1.3);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + 1.35);
  }

  // Authentic soothing Airport PA Announcement Chimes ("ding-dong-ding-dong")
  public playAirportChime(variant: 0 | 1 = 0, scale = 0.34): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const notes =
      variant === 0
        ? [349.23, 440.0, 523.25, 698.46] // F4 - A4 - C5 - F5 classic boarding chime
        : [659.25, 523.25, 392.0];        // E5 - C5 - G4 gate announcement chime

    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const overtone = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      const st = t + idx * 0.24;

      osc.type = 'sine';
      overtone.type = 'triangle';
      osc.frequency.setValueAtTime(f, st);
      overtone.frequency.setValueAtTime(f * 2, st);

      const og = this.ctx!.createGain();
      og.gain.value = 0.14;

      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(scale * (idx === notes.length - 1 ? 1.0 : 0.85), st + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.95);

      osc.connect(g);
      overtone.connect(og);
      og.connect(g);
      g.connect(this.sfxGain!);

      osc.start(st);
      overtone.start(st);
      osc.stop(st + 1.0);
      overtone.stop(st + 1.0);
    });
  }

  // Playful tactile suitcase impact & bounce SFX (rate-limited for cascading piles)
  public playLuggageBounce(intensity = 0.7): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBounceAt < 42) return;
    this.lastBounceAt = nowMs;

    const t = this.ctx.currentTime;
    const amp = Math.max(0.08, Math.min(0.42, intensity * 0.34));
    const baseFreq = 95 + Math.random() * 58;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.45, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.62, t + 0.11);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.14);

    // Subtle crisp plastic shell / wheel clack
    const bufSize = Math.floor(this.ctx.sampleRate * 0.025);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1100 + Math.random() * 650;
    const ng = this.ctx.createGain();
    ng.gain.value = amp * 0.28;
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.sfxGain);
    src.start(t);
  }

  public playLuggageSlide(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const dur = 0.16;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, t);
    bp.frequency.exponentialRampToValueAtTime(1450, t + dur);
    bp.Q.value = 2.0;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
  }

  public playLuggageDrop(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(58, t + 0.18);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  public playClick(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, t);
    osc.frequency.exponentialRampToValueAtTime(860, t + 0.055);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playGlobeTick(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, t);
    osc.frequency.exponentialRampToValueAtTime(600, t + 0.07);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playWhoosh(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const dur = 0.26;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(380, t);
    filter.frequency.exponentialRampToValueAtTime(1700, t + dur * 0.65);
    filter.Q.value = 1.3;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.07);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
  }

  public playCorrect(chain: number, vip = false): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const scale = [
      523.25, 587.33, 659.25, 783.99, 880.0,
      987.77, 1046.5, 1174.66, 1318.51, 1567.98,
    ];
    const base = scale[Math.min(Math.max(0, chain - 1), scale.length - 1)] || 523.25;
    const notes =
      chain >= 10
        ? [base, base * 1.25, base * 1.5, base * 2]
        : vip || chain >= 5
          ? [base, base * 1.25, base * 1.5]
          : [base, base * 1.25];
    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.048;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(idx === 3 ? 0.2 : 0.28, st + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.23);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(st);
      osc.stop(st + 0.25);
    });
  }

  public playSlowMo(activate: boolean): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    if (activate) {
      osc.frequency.setValueAtTime(680, t);
      osc.frequency.exponentialRampToValueAtTime(210, t + 0.38);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.32, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.44);

      // Soft airy bandpass shimmer underneath
      const dur = 0.38;
      const bufSize = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2600, t);
      bp.frequency.exponentialRampToValueAtTime(620, t + dur);
      bp.Q.value = 3.2;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.14, t + 0.06);
      ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxGain);
      src.start(t);
    } else {
      osc.frequency.setValueAtTime(260, t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.22);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.26);
    }
  }

  public playTurboSurge(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [440, 660].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.085;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.24, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(st);
      osc.stop(st + 0.24);
    });
    this.playWhoosh();
  }

  public playMissionClaim(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [659.25, 880.0, 1318.51].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.06;
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.3, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.3);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(st);
      osc.stop(st + 0.32);
    });
  }

  public playMysteryReveal(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.14);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  public playRejectGood(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [440, 660, 880].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.04;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.18, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(st);
      osc.stop(st + 0.15);
    });
  }

  public playPaperRip(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const dur = 0.34;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.sin((i / bufSize) * Math.PI);
      const jitter = i % 90 < 24 ? 1 : 0.35;
      data[i] = (Math.random() * 2 - 1) * env * jitter;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, t);
    filter.frequency.exponentialRampToValueAtTime(900, t + dur);
    filter.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.46, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t);

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, t);
    osc.frequency.linearRampToValueAtTime(112, t + 0.25);
    og.gain.setValueAtTime(0.15, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.29);
  }

  // Realistic progressive tearing sound synchronized with the perforated boarding pass split (~0.88s)
  public playPaperRipLong(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const dur = 0.88;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);

    for (let i = 0; i < bufSize; i++) {
      const u = i / bufSize;
      // Progressive envelope: quick grab -> sustained ripping along perforation -> crisp final snap
      const env =
        u < 0.06
          ? u / 0.06
          : u < 0.86
            ? 0.72 + Math.sin(u * 48) * 0.22 + (Math.random() > 0.94 ? 0.35 : 0)
            : Math.max(0, (1 - u) / 0.14) * 1.15;
      // Paper fiber crackle modulation simulating perforated teeth popping one by one
      const tooth = (i % 640 < 170) ? 1.0 : 0.42;
      data[i] = (Math.random() * 2 - 1) * env * tooth;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(950, t);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, t);
    bp.frequency.linearRampToValueAtTime(3400, t + dur * 0.55);
    bp.frequency.exponentialRampToValueAtTime(1400, t + dur);
    bp.Q.value = 1.15;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.62, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.02);

    src.connect(hp);
    hp.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(t);

    // Subtle crisp final snap pop when the last paper edge parts
    const snapOsc = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    snapOsc.type = 'triangle';
    snapOsc.frequency.setValueAtTime(190, t + dur * 0.82);
    snapOsc.frequency.exponentialRampToValueAtTime(70, t + dur * 0.98);
    sg.gain.setValueAtTime(0.001, t + dur * 0.82);
    sg.gain.linearRampToValueAtTime(0.28, t + dur * 0.84);
    sg.gain.exponentialRampToValueAtTime(0.001, t + dur);
    snapOsc.connect(sg);
    sg.connect(this.sfxGain);
    snapOsc.start(t + dur * 0.82);
    snapOsc.stop(t + dur + 0.02);
  }

  // Realistic synthesized airplane turbine spool-up, runway roar, and departure fade (~3.2s)
  public playTakeoff(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const dur = 3.2;

    // Jet fan whine / turbine spool-up
    const turbine = this.ctx.createOscillator();
    const tGain = this.ctx.createGain();
    turbine.type = 'sawtooth';
    turbine.frequency.setValueAtTime(110, t);
    turbine.frequency.exponentialRampToValueAtTime(520, t + 1.9);
    turbine.frequency.exponentialRampToValueAtTime(310, t + dur);

    const tFilter = this.ctx.createBiquadFilter();
    tFilter.type = 'lowpass';
    tFilter.frequency.setValueAtTime(380, t);
    tFilter.frequency.exponentialRampToValueAtTime(1600, t + 1.7);
    tFilter.frequency.exponentialRampToValueAtTime(420, t + dur);

    tGain.gain.setValueAtTime(0.001, t);
    tGain.gain.linearRampToValueAtTime(0.11, t + 1.2);
    tGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    turbine.connect(tFilter);
    tFilter.connect(tGain);
    tGain.connect(this.sfxGain);
    turbine.start(t);
    turbine.stop(t + dur + 0.05);

    // Exhaust roar (filtered noise sweeping up & fading into the sky)
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufSize; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.08 * w) / 1.08;
      data[i] = last * 3.0;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(180, t);
    bp.frequency.exponentialRampToValueAtTime(920, t + 1.6);
    bp.frequency.exponentialRampToValueAtTime(240, t + dur);
    bp.Q.value = 0.7;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, t);
    nGain.gain.linearRampToValueAtTime(0.36, t + 1.35);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(t);
  }

  public playFlightDelayedAnnouncement(flightCode: string): void {
    if (!this.sfxEnabled) return;
    this.playAirportChime(1, 0.3);
    const template = PA_DELAYED;
    const msg = template.replace('{flight}', flightCode);
    window.setTimeout(() => {
      if (this.sfxEnabled) {
        this.speakPA(msg, 0.92, 0.95, 0.75);
      }
    }, 950);
  }

  public playWin(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    this.playAirportChime(0, 0.36);
    window.setTimeout(() => this.playTakeoff(), 450);
  }

  public playLose(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const st = t + idx * 0.14;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.2, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.34);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(st);
      osc.stop(st + 0.36);
    });
  }


  // ---------------- Gate Rush passenger SFX ----------------
  private blip(freq: number, dur: number, type: OscillatorType, vol: number, delay = 0, slideTo?: number): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** Soft pop when a passenger is selected */
  public playSelect(): void {
    this.blip(660, 0.09, 'sine', 0.16, 0, 990);
  }

  /** Boarding-pass scanner beep at the gate desk */
  public playScanBeep(ok: boolean): void {
    if (ok) {
      this.blip(1568, 0.08, 'square', 0.07);
      this.blip(2093, 0.12, 'square', 0.07, 0.09);
    } else {
      this.blip(220, 0.18, 'square', 0.09);
      this.blip(196, 0.24, 'square', 0.09, 0.2);
    }
  }

  /** Tiny footstep tick */
  public playStep(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    const now = performance.now();
    if (now - this.lastBounceAt < 70) return;
    this.lastBounceAt = now;
    this.blip(140 + Math.random() * 40, 0.05, 'triangle', 0.05, 0, 90);
  }

  /** Cushion "pomf" as a passenger sits down */
  public playSit(): void {
    this.blip(260, 0.14, 'sine', 0.13, 0, 150);
  }

  /** Alarm-clock wake-up for sleepy passengers */
  public playWakeUp(): void {
    for (let i = 0; i < 4; i++) this.blip(i % 2 ? 1760 : 1480, 0.06, 'square', 0.05, i * 0.07);
  }

  /** Grumpy passenger leaves the queue */
  public playGrumble(): void {
    this.blip(180, 0.22, 'sawtooth', 0.07, 0, 110);
    this.blip(150, 0.26, 'sawtooth', 0.06, 0.18, 90);
  }

  /** Passport stamp thunk */
  public playStamp(): void {
    this.blip(120, 0.09, 'triangle', 0.22, 0, 60);
    this.blip(900, 0.05, 'square', 0.04, 0.02);
  }

  /** Boarding complete fanfare */
  public playBoardingComplete(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.blip(f, 0.22, 'triangle', 0.12, i * 0.08));
  }

  /** Gate sign flip (split-flap) clatter */
  public playFlap(): void {
    for (let i = 0; i < 7; i++) this.blip(2400 + Math.random() * 800, 0.025, 'square', 0.025, i * 0.035);
  }

  public playIntroChime(): void {
    if (!this.sfxEnabled || !this.ctx || !this.sfxGain) return;
    this.playAirportChime(1, 0.24);
  }
}

export const audio = new AudioEngine();
