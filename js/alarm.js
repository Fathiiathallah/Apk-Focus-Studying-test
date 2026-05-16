/**
 * Smart Focus & Study Tracker - Alarm Module
 * Web Audio API based alarm system with vibration support
 */

class AlarmManager {
  constructor() {
    this.audioCtx = null;
    this.volume = 0.7;
    this.vibrationEnabled = true;
    this._lastAlarm = { level: 0, time: 0 };
    this._cooldowns = { 1: 5000, 2: 8000, 3: 3000 }; // ms between same-level alarms
    this._isPlaying = false;
    this._activeOscillators = [];
  }

  /**
   * Initialize the audio context (must be called after user interaction)
   */
  init() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  /**
   * Play alarm based on level
   * @param {number} level - 1 (soft beep), 2 (repeated beep), 3 (loud buzzer)
   * @param {string} reason - 'distraction', 'sleeping', 'absent', 'posture'
   */
  play(level, reason = '') {
    const now = Date.now();
    
    // Check cooldown
    if (this._lastAlarm.level === level && 
        now - this._lastAlarm.time < this._cooldowns[level]) {
      return;
    }

    this.init();
    this._lastAlarm = { level, time: now };

    // Stop any currently playing alarm
    this.stop();

    switch (level) {
      case 1:
        this._playSoftBeep();
        this._vibrate([100]);
        break;
      case 2:
        this._playRepeatedBeep();
        this._vibrate([100, 50, 100, 50, 100]);
        break;
      case 3:
        this._playLoudBuzzer();
        this._vibrate([200, 100, 200, 100, 200, 100, 200]);
        break;
    }
  }

  /**
   * Play a notification sound (for break transitions)
   */
  playNotification() {
    this.init();
    this.stop();
    this._playChime();
    this._vibrate([100, 50, 100]);
  }

  /**
   * Stop all active sounds
   */
  stop() {
    this._activeOscillators.forEach(osc => {
      try { osc.stop(); } catch(e) {}
    });
    this._activeOscillators = [];
    this._isPlaying = false;
  }

  /**
   * Set volume (0 to 1)
   */
  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  /**
   * Enable/disable vibration
   */
  setVibration(enabled) {
    this.vibrationEnabled = enabled;
  }

  // ===== PRIVATE SOUND GENERATORS =====

  /**
   * Level 1: Soft single beep
   * @private
   */
  _playSoftBeep() {
    const ctx = this.audioCtx;
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(this.volume * 0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.connect(gain);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.3);
    this._activeOscillators.push(osc);
  }

  /**
   * Level 2: Repeated beeps
   * @private
   */
  _playRepeatedBeep() {
    const ctx = this.audioCtx;

    for (let i = 0; i < 3; i++) {
      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      const startTime = ctx.currentTime + i * 0.25;
      gain.gain.setValueAtTime(this.volume * 0.5, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.15);

      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1200, startTime);
      osc.frequency.linearRampToValueAtTime(800, startTime + 0.15);
      osc.connect(gain);
      osc.start(startTime);
      osc.stop(startTime + 0.15);
      this._activeOscillators.push(osc);
    }
  }

  /**
   * Level 3: Loud buzzer
   * @private
   */
  _playLoudBuzzer() {
    const ctx = this.audioCtx;

    for (let i = 0; i < 5; i++) {
      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      const startTime = ctx.currentTime + i * 0.2;
      gain.gain.setValueAtTime(this.volume * 0.7, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.12);

      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1500, startTime);
      osc.frequency.linearRampToValueAtTime(600, startTime + 0.12);
      osc.connect(gain);
      osc.start(startTime);
      osc.stop(startTime + 0.12);
      this._activeOscillators.push(osc);
    }
  }

  /**
   * Break transition chime
   * @private
   */
  _playChime() {
    const ctx = this.audioCtx;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5

    notes.forEach((freq, i) => {
      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      const startTime = ctx.currentTime + i * 0.15;
      gain.gain.setValueAtTime(this.volume * 0.4, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.4);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      osc.connect(gain);
      osc.start(startTime);
      osc.stop(startTime + 0.4);
      this._activeOscillators.push(osc);
    });
  }

  /**
   * Vibrate the device
   * @private
   */
  _vibrate(pattern) {
    if (this.vibrationEnabled && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  }

  /**
   * Cleanup
   */
  destroy() {
    this.stop();
    if (this.audioCtx) {
      this.audioCtx.close();
      this.audioCtx = null;
    }
  }
}
