/**
 * Smart Focus & Study Tracker - Pomodoro Timer
 */

class PomodoroTimer {
  constructor() {
    this.focusDuration = 25 * 60;
    this.breakDuration = 5 * 60;
    this.longBreakDuration = 15 * 60;
    this.longBreakInterval = 4;
    this.currentTime = 0;
    this.totalElapsed = 0;
    this.isRunning = false;
    this.isPaused = false;
    this.isBreak = false;
    this.pomodoroCount = 0;
    this.currentPhase = 'setup';
    this._intervalId = null;
    this.callbacks = {
      onTick: null, onFocusStart: null, onFocusEnd: null,
      onBreakStart: null, onBreakEnd: null, onComplete: null, onPomodoroComplete: null,
    };
  }

  configure({ focusMinutes, breakMinutes, longBreakMinutes, longBreakInterval }) {
    if (focusMinutes) this.focusDuration = focusMinutes * 60;
    if (breakMinutes) this.breakDuration = breakMinutes * 60;
    if (longBreakMinutes) this.longBreakDuration = longBreakMinutes * 60;
    if (longBreakInterval) this.longBreakInterval = longBreakInterval;
  }

  start() {
    this.currentTime = this.focusDuration;
    this.isRunning = true;
    this.isPaused = false;
    this.isBreak = false;
    this.currentPhase = 'focus';
    if (this.callbacks.onFocusStart) this.callbacks.onFocusStart(this.pomodoroCount + 1);
    this._startInterval();
  }

  pause() {
    if (!this.isRunning || this.isPaused) return;
    this.isPaused = true;
    clearInterval(this._intervalId);
  }

  resume() {
    if (!this.isPaused) return;
    this.isPaused = false;
    this._startInterval();
  }

  stop() {
    clearInterval(this._intervalId);
    this.isRunning = false;
    this.isPaused = false;
    this.currentPhase = 'complete';
    if (this.callbacks.onComplete) {
      this.callbacks.onComplete({
        pomodoroCount: this.pomodoroCount,
        totalElapsed: this.totalElapsed,
        totalMinutes: Math.floor(this.totalElapsed / 60),
      });
    }
  }

  getFormattedTime() {
    const m = Math.floor(this.currentTime / 60);
    const s = this.currentTime % 60;
    return `${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
  }

  getProgress() {
    const total = this.isBreak
      ? (this._isLongBreak() ? this.longBreakDuration : this.breakDuration)
      : this.focusDuration;
    return ((total - this.currentTime) / total) * 100;
  }

  getTotalFocusMinutes() { return Math.floor(this.totalElapsed / 60); }

  _startInterval() {
    this._intervalId = setInterval(() => {
      if (this.currentTime > 0) {
        this.currentTime--;
        if (!this.isBreak) this.totalElapsed++;
        if (this.callbacks.onTick) {
          this.callbacks.onTick({
            time: this.getFormattedTime(), progress: this.getProgress(),
            isBreak: this.isBreak, remaining: this.currentTime, totalElapsed: this.totalElapsed,
          });
        }
      } else {
        this._onPhaseEnd();
      }
    }, 1000);
  }

  _onPhaseEnd() {
    clearInterval(this._intervalId);
    if (this.isBreak) {
      this.isBreak = false;
      this.currentPhase = 'focus';
      this.currentTime = this.focusDuration;
      if (this.callbacks.onBreakEnd) this.callbacks.onBreakEnd();
      if (this.callbacks.onFocusStart) this.callbacks.onFocusStart(this.pomodoroCount + 1);
      this._startInterval();
    } else {
      this.pomodoroCount++;
      if (this.callbacks.onFocusEnd) this.callbacks.onFocusEnd(this.pomodoroCount);
      if (this.callbacks.onPomodoroComplete) this.callbacks.onPomodoroComplete(this.pomodoroCount);
      this.isBreak = true;
      this.currentPhase = 'break';
      this.currentTime = this._isLongBreak() ? this.longBreakDuration : this.breakDuration;
      if (this.callbacks.onBreakStart) this.callbacks.onBreakStart(this._isLongBreak());
      this._startInterval();
    }
  }

  _isLongBreak() {
    return this.pomodoroCount > 0 && this.pomodoroCount % this.longBreakInterval === 0;
  }

  on(event, cb) { if (this.callbacks.hasOwnProperty(event)) this.callbacks[event] = cb; }
  destroy() { clearInterval(this._intervalId); this.isRunning = false; }
}
