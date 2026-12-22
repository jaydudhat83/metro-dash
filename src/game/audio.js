export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.coinStreak = 0;
    this.lastCoinTime = 0;
    this.musicTimer = null;
    this.musicStep = 0;
    this.playing = false;
    this.tempoBpm = 128;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.85;
        this.master.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxEnabled ? 0.65 : 0;
        this.sfxGain.connect(this.master);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicEnabled ? 0.24 : 0;
        this.musicGain.connect(this.master);
      } catch {
        return;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setSettings({ sfx, music }) {
    if (typeof sfx === 'boolean') {
      this.sfxEnabled = sfx;
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(sfx ? 0.65 : 0, this.ctx.currentTime, 0.03);
      }
    }
    if (typeof music === 'boolean') {
      this.musicEnabled = music;
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(music ? 0.24 : 0, this.ctx.currentTime, 0.05);
      }
      if (!music) this.stopMusic();
      else if (this.playing) this.startMusic();
    }
  }

  setPlaying(isPlaying, speedFactor = 1) {
    this.playing = isPlaying;
    this.tempoBpm = 124 + Math.min(28, (speedFactor - 1) * 32);
    if (isPlaying && this.musicEnabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  updateTempo(speedFactor) {
    this.tempoBpm = 124 + Math.min(30, Math.max(0, speedFactor - 1) * 28);
  }

  startMusic() {
    if (this.musicTimer || !this.musicEnabled || !this.ctx) return;
    const bassLine = [110, 0, 110, 130.8, 146.8, 0, 130.8, 98, 110, 0, 110, 164.8, 146.8, 130.8, 110, 98];
    const leadLine = [440, 0, 523.3, 0, 587.3, 0, 523.3, 659.3, 440, 0, 0, 523.3, 587.3, 523.3, 440, 392];

    const tick = () => {
      if (!this.playing || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') {
        this.musicTimer = setTimeout(tick, 180);
        return;
      }
      const now = this.ctx.currentTime;
      const step = this.musicStep % 16;
      const stepDur = 60 / this.tempoBpm / 2;

      // Punchy kick on 0,4,8,12
      if (step % 4 === 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(145, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
        g.gain.setValueAtTime(0.45, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.14);
      }

      // Crisp offbeat hi-hat
      if (step % 2 === 1) {
        this.noiseBurst(0.025, 6500, 0.08, this.musicGain);
      }

      // Funk bass
      const bass = bassLine[step];
      if (bass) {
        const osc = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(bass, now);
        f.type = 'lowpass';
        f.frequency.setValueAtTime(520, now);
        f.frequency.exponentialRampToValueAtTime(180, now + stepDur * 0.85);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 0.9);
        osc.connect(f);
        f.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + stepDur);
      }

      // Bright arcade synth pluck
      const lead = leadLine[step];
      if (lead && (this.musicStep % 32 >= 8)) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(lead, now);
        g.gain.setValueAtTime(0.09, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + stepDur * 0.72);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + stepDur * 0.8);
      }

      this.musicStep++;
      this.musicTimer = setTimeout(tick, Math.max(85, stepDur * 1000));
    };
    tick();
  }

  stopMusic() {
    if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  tone(freqStart, freqEnd, dur, type = 'sine', gainVal = 0.25, delay = 0) {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + dur);
    }
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  noiseBurst(dur, filterFreq, gainVal, dest = this.sfxGain) {
    if (!this.ctx || !dest || this.ctx.state !== 'running') return;
    const samples = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, samples, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < samples; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    const now = this.ctx.currentTime;
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(now);
  }

  playClick() {
    this.unlock();
    this.tone(540, 720, 0.06, 'triangle', 0.16);
  }

  playCoin() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastCoinTime < 420) {
      this.coinStreak = Math.min(10, this.coinStreak + 1);
    } else {
      this.coinStreak = 0;
    }
    this.lastCoinTime = nowMs;
    const base = 760 + this.coinStreak * 48;
    this.tone(base, base * 1.32, 0.09, 'sine', 0.18);
    this.tone(base * 1.5, base * 1.98, 0.08, 'triangle', 0.08, 0.025);
  }

  playLane() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    this.tone(240, 420, 0.075, 'triangle', 0.13);
    this.noiseBurst(0.05, 1800, 0.08);
  }

  playJump(superJump = false) {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    this.tone(superJump ? 220 : 190, superJump ? 760 : 520, superJump ? 0.22 : 0.14, 'triangle', 0.22);
    if (superJump) {
      this.tone(380, 980, 0.18, 'sine', 0.12, 0.04);
    }
  }

  playRoll() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    this.tone(310, 120, 0.12, 'sawtooth', 0.08);
    this.noiseBurst(0.14, 1200, 0.1);
  }

  playPowerup() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    this.tone(440, 554, 0.11, 'triangle', 0.22, 0);
    this.tone(554, 659, 0.11, 'triangle', 0.22, 0.07);
    this.tone(659, 880, 0.22, 'triangle', 0.24, 0.14);
  }

  playHoverboardOn() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    this.tone(180, 620, 0.2, 'sawtooth', 0.14);
    this.tone(520, 1040, 0.24, 'sine', 0.16, 0.06);
  }

  playHoverboardBreak() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    this.noiseBurst(0.32, 320, 0.32);
    this.tone(420, 80, 0.3, 'sawtooth', 0.22);
    this.tone(880, 260, 0.22, 'triangle', 0.16, 0.05);
  }

  playJetpack() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    this.noiseBurst(0.42, 420, 0.22);
    this.tone(160, 480, 0.36, 'sawtooth', 0.14);
    this.tone(523, 1046, 0.24, 'triangle', 0.16, 0.12);
  }

  playStumble() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    this.tone(180, 75, 0.2, 'square', 0.2);
    // Whistle chirp
    this.tone(1500, 1950, 0.09, 'sine', 0.12, 0.08);
    this.tone(1900, 1450, 0.12, 'sine', 0.12, 0.18);
  }

  playCrash() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    this.noiseBurst(0.38, 220, 0.34);
    this.tone(160, 44, 0.36, 'sawtooth', 0.28);
    this.tone(1400, 1100, 0.14, 'sine', 0.1, 0.22);
  }

  playTrainHorn() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    this.tone(311, 290, 0.35, 'sawtooth', 0.08);
    this.tone(370, 345, 0.35, 'sawtooth', 0.06);
  }

  playMissionComplete() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.16, 'triangle', 0.22, i * 0.085);
    });
  }

  playRevive() {
    if (!this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') return;
    this.tone(320, 640, 0.15, 'triangle', 0.22, 0);
    this.tone(480, 960, 0.22, 'sine', 0.22, 0.1);
  }
}
