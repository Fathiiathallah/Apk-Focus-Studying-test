/**
 * Smart Focus & Study Tracker - Focus Engine
 * Combines face tracking and pose tracking data to produce a focus score
 */

class FocusEngine {
  constructor() {
    // State
    this.focusScore = 100;
    this.status = 'focused'; // focused, distracted, sleeping, absent
    this.postureStatus = 'good'; // good, bad

    // Timers
    this._distractionStart = null;
    this._eyesClosedStart = null;
    this._absentStart = null;
    this._lastPostureAlert = 0;

    // Counters
    this.totalDistractions = 0;
    this.totalPostureAlerts = 0;
    this._scoreHistory = [];

    // Thresholds (in ms)
    this.THRESHOLDS = {
      DISTRACTION_WARNING: 3000,   // 3s of looking away → warning
      DISTRACTION_ALARM: 8000,     // 8s → alarm
      SLEEP_ALARM: 5000,           // 5s eyes closed → alarm
      ABSENT_ALARM: 10000,         // 10s face lost → alarm
      POSTURE_COOLDOWN: 30000,     // 30s between posture alerts
      SCORE_DECAY_RATE: 0.5,       // points per second of distraction
      SCORE_RECOVERY_RATE: 0.3,    // points per second of focus
    };

    // Callbacks
    this.callbacks = {
      onDistracted: null,
      onSleeping: null,
      onAbsent: null,
      onFocused: null,
      onPostureAlert: null,
      onScoreChange: null,
      onAlarmTrigger: null,       // { level: 1|2|3, reason: string }
    };
  }

  /**
   * Set sensitivity level
   * @param {string} level - 'low', 'medium', 'high'
   */
  setSensitivity(level) {
    switch (level) {
      case 'low':
        this.THRESHOLDS.DISTRACTION_WARNING = 5000;
        this.THRESHOLDS.DISTRACTION_ALARM = 12000;
        this.THRESHOLDS.SLEEP_ALARM = 8000;
        this.THRESHOLDS.ABSENT_ALARM = 15000;
        break;
      case 'high':
        this.THRESHOLDS.DISTRACTION_WARNING = 2000;
        this.THRESHOLDS.DISTRACTION_ALARM = 5000;
        this.THRESHOLDS.SLEEP_ALARM = 3000;
        this.THRESHOLDS.ABSENT_ALARM = 7000;
        break;
      default: // medium - use defaults
        this.THRESHOLDS.DISTRACTION_WARNING = 3000;
        this.THRESHOLDS.DISTRACTION_ALARM = 8000;
        this.THRESHOLDS.SLEEP_ALARM = 5000;
        this.THRESHOLDS.ABSENT_ALARM = 10000;
    }
  }

  /**
   * Process detection results (called each frame)
   * @param {object} faceResult - from FaceTracker.detect()
   * @param {object} poseResult - from PoseTracker.detect() (optional)
   */
  update(faceResult, poseResult = null) {
    const now = Date.now();

    // ===== FACE ANALYSIS =====
    if (!faceResult || !faceResult.faceDetected) {
      this._handleAbsent(now);
    } else if (faceResult.eyeState?.bothClosed) {
      this._handleSleeping(now);
    } else if (!faceResult.gaze?.isCenter) {
      this._handleDistracted(now);
    } else {
      this._handleFocused(now);
    }

    // ===== POSTURE ANALYSIS =====
    if (poseResult && poseResult.poseDetected && !poseResult.isGoodPosture) {
      if (now - this._lastPostureAlert > this.THRESHOLDS.POSTURE_COOLDOWN) {
        this.postureStatus = 'bad';
        this.totalPostureAlerts++;
        this._lastPostureAlert = now;
        if (this.callbacks.onPostureAlert) {
          this.callbacks.onPostureAlert(poseResult);
        }
        this._triggerAlarm(1, 'posture');
      }
    } else if (poseResult && poseResult.poseDetected && poseResult.isGoodPosture) {
      this.postureStatus = 'good';
    }

    // ===== SCORE UPDATE =====
    this._updateScore(now);

    // Notify score change
    if (this.callbacks.onScoreChange) {
      this.callbacks.onScoreChange(this.focusScore, this.status);
    }
  }

  /**
   * Handle focused state
   * @private
   */
  _handleFocused(now) {
    // Clear all timers
    this._distractionStart = null;
    this._eyesClosedStart = null;
    this._absentStart = null;

    if (this.status !== 'focused') {
      this.status = 'focused';
      if (this.callbacks.onFocused) this.callbacks.onFocused();
    }
  }

  /**
   * Handle distracted state (looking away)
   * @private
   */
  _handleDistracted(now) {
    this._eyesClosedStart = null;
    this._absentStart = null;

    if (!this._distractionStart) {
      this._distractionStart = now;
    }

    const duration = now - this._distractionStart;

    if (this.status !== 'distracted') {
      this.status = 'distracted';
      if (this.callbacks.onDistracted) this.callbacks.onDistracted();
    }

    if (duration >= this.THRESHOLDS.DISTRACTION_ALARM) {
      this._triggerAlarm(2, 'distraction');
      this.totalDistractions++;
      this._distractionStart = now; // Reset to prevent spam
    } else if (duration >= this.THRESHOLDS.DISTRACTION_WARNING) {
      this._triggerAlarm(1, 'distraction');
    }
  }

  /**
   * Handle sleeping state (eyes closed)
   * @private
   */
  _handleSleeping(now) {
    this._distractionStart = null;
    this._absentStart = null;

    if (!this._eyesClosedStart) {
      this._eyesClosedStart = now;
    }

    const duration = now - this._eyesClosedStart;

    if (this.status !== 'sleeping') {
      this.status = 'sleeping';
      if (this.callbacks.onSleeping) this.callbacks.onSleeping();
    }

    if (duration >= this.THRESHOLDS.SLEEP_ALARM) {
      this._triggerAlarm(3, 'sleeping');
      this._eyesClosedStart = now; // Reset
    }
  }

  /**
   * Handle absent state (face not detected)
   * @private
   */
  _handleAbsent(now) {
    this._distractionStart = null;
    this._eyesClosedStart = null;

    if (!this._absentStart) {
      this._absentStart = now;
    }

    const duration = now - this._absentStart;

    if (this.status !== 'absent') {
      this.status = 'absent';
      if (this.callbacks.onAbsent) this.callbacks.onAbsent();
    }

    if (duration >= this.THRESHOLDS.ABSENT_ALARM) {
      this._triggerAlarm(3, 'absent');
      this._absentStart = now; // Reset
    }
  }

  /**
   * Update focus score based on current state
   * @private
   */
  _updateScore(now) {
    const deltaSeconds = 1 / 30; // Approximate per-frame at 30fps

    switch (this.status) {
      case 'focused':
        this.focusScore = Math.min(100, this.focusScore + this.THRESHOLDS.SCORE_RECOVERY_RATE * deltaSeconds);
        break;
      case 'distracted':
        this.focusScore = Math.max(0, this.focusScore - this.THRESHOLDS.SCORE_DECAY_RATE * deltaSeconds);
        break;
      case 'sleeping':
        this.focusScore = Math.max(0, this.focusScore - this.THRESHOLDS.SCORE_DECAY_RATE * 2 * deltaSeconds);
        break;
      case 'absent':
        this.focusScore = Math.max(0, this.focusScore - this.THRESHOLDS.SCORE_DECAY_RATE * 1.5 * deltaSeconds);
        break;
    }

    this.focusScore = Math.round(this.focusScore * 10) / 10;

    // Track history for average calculation
    this._scoreHistory.push(this.focusScore);
    if (this._scoreHistory.length > 1800) { // Keep ~1 minute at 30fps
      this._scoreHistory = this._scoreHistory.slice(-900);
    }
  }

  /**
   * Trigger an alarm
   * @private
   */
  _triggerAlarm(level, reason) {
    if (this.callbacks.onAlarmTrigger) {
      this.callbacks.onAlarmTrigger({ level, reason });
    }
  }

  /**
   * Get average focus score
   * @returns {number}
   */
  getAverageScore() {
    if (this._scoreHistory.length === 0) return 100;
    return Math.round(
      this._scoreHistory.reduce((a, b) => a + b, 0) / this._scoreHistory.length
    );
  }

  /**
   * Get session summary
   * @returns {object}
   */
  getSummary() {
    return {
      avgFocusScore: this.getAverageScore(),
      totalDistractions: this.totalDistractions,
      totalPostureAlerts: this.totalPostureAlerts,
      finalScore: Math.round(this.focusScore),
    };
  }

  /**
   * Reset all state
   */
  reset() {
    this.focusScore = 100;
    this.status = 'focused';
    this.postureStatus = 'good';
    this._distractionStart = null;
    this._eyesClosedStart = null;
    this._absentStart = null;
    this._lastPostureAlert = 0;
    this.totalDistractions = 0;
    this.totalPostureAlerts = 0;
    this._scoreHistory = [];
  }

  /**
   * Set event callbacks
   */
  on(event, callback) {
    if (this.callbacks.hasOwnProperty(event)) {
      this.callbacks[event] = callback;
    }
  }
}
