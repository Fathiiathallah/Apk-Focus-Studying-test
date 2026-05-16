/**
 * Smart Focus & Study Tracker - Storage Module
 * Abstraction layer over localStorage, designed to be replaceable with a backend API.
 */

class StorageManager {
  constructor() {
    this.PREFIX = 'sf_';
    this.KEYS = {
      SESSIONS: 'sf_sessions',
      SETTINGS: 'sf_settings',
      PROFILE: 'sf_profile',
      PARENT: 'sf_parent',
      STREAK: 'sf_streak',
    };
    this._initDefaults();
  }

  // ========== PRIVATE HELPERS ==========

  _initDefaults() {
    if (!this._get(this.KEYS.SETTINGS)) {
      this._set(this.KEYS.SETTINGS, {
        focusDuration: 25,
        breakDuration: 5,
        longBreakDuration: 15,
        longBreakInterval: 4,
        sensitivity: 'medium', // low, medium, high
        alarmVolume: 0.7,
        alarmVibration: true,
        darkMode: true,
        language: 'id',
        faceTracking: true,
        postureDetection: true,
        batterySaver: false,
      });
    }

    if (!this._get(this.KEYS.PROFILE)) {
      this._set(this.KEYS.PROFILE, {
        name: '',
        avatar: '🎓',
        createdAt: new Date().toISOString(),
      });
    }

    if (!this._get(this.KEYS.SESSIONS)) {
      this._set(this.KEYS.SESSIONS, []);
    }

    if (!this._get(this.KEYS.PARENT)) {
      this._set(this.KEYS.PARENT, {
        pin: null,
        enabled: false,
        schedules: [],
      });
    }
  }

  _get(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      console.error(`StorageManager: Error reading ${key}`, e);
      return null;
    }
  }

  _set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error(`StorageManager: Error writing ${key}`, e);
      return false;
    }
  }

  // ========== SETTINGS ==========

  getSettings() {
    return this._get(this.KEYS.SETTINGS);
  }

  updateSettings(partial) {
    const current = this.getSettings();
    return this._set(this.KEYS.SETTINGS, { ...current, ...partial });
  }

  // ========== PROFILE ==========

  getProfile() {
    return this._get(this.KEYS.PROFILE);
  }

  updateProfile(partial) {
    const current = this.getProfile();
    return this._set(this.KEYS.PROFILE, { ...current, ...partial });
  }

  // ========== SESSIONS ==========

  getSessions() {
    return this._get(this.KEYS.SESSIONS) || [];
  }

  addSession(session) {
    const sessions = this.getSessions();
    const newSession = {
      id: this._generateId(),
      date: new Date().toISOString(),
      ...session,
    };
    sessions.unshift(newSession); // newest first
    this._set(this.KEYS.SESSIONS, sessions);
    this._updateStreak();
    return newSession;
  }

  deleteSession(id) {
    const sessions = this.getSessions().filter(s => s.id !== id);
    return this._set(this.KEYS.SESSIONS, sessions);
  }

  getSessionsByDate(dateStr) {
    // dateStr format: 'YYYY-MM-DD'
    return this.getSessions().filter(s => s.date.startsWith(dateStr));
  }

  getTodaySessions() {
    const today = new Date().toISOString().split('T')[0];
    return this.getSessionsByDate(today);
  }

  getWeekSessions() {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return this.getSessions().filter(s => new Date(s.date) >= weekAgo);
  }

  // ========== STATS ==========

  getTodayStats() {
    const sessions = this.getTodaySessions();
    if (sessions.length === 0) {
      return { totalMinutes: 0, sessions: 0, avgScore: 0, streak: this.getStreak() };
    }

    const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration || 0), 0);
    const avgScore = Math.round(
      sessions.reduce((sum, s) => sum + (s.avgFocusScore || 0), 0) / sessions.length
    );

    return {
      totalMinutes,
      sessions: sessions.length,
      avgScore,
      streak: this.getStreak(),
    };
  }

  getWeekStats() {
    const sessions = this.getWeekSessions();
    const days = {};

    // Initialize 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      days[key] = { totalMinutes: 0, sessions: 0, avgScore: 0 };
    }

    sessions.forEach(s => {
      const key = s.date.split('T')[0];
      if (days[key]) {
        days[key].totalMinutes += s.duration || 0;
        days[key].sessions += 1;
        days[key].avgScore += s.avgFocusScore || 0;
      }
    });

    // Compute averages
    Object.keys(days).forEach(key => {
      if (days[key].sessions > 0) {
        days[key].avgScore = Math.round(days[key].avgScore / days[key].sessions);
      }
    });

    return days;
  }

  // ========== STREAK ==========

  getStreak() {
    const streak = this._get(this.KEYS.STREAK);
    return streak?.count || 0;
  }

  _updateStreak() {
    const streak = this._get(this.KEYS.STREAK) || { count: 0, lastDate: null };
    const today = new Date().toISOString().split('T')[0];

    if (streak.lastDate === today) return; // Already updated today

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (streak.lastDate === yesterdayStr) {
      streak.count += 1;
    } else if (streak.lastDate !== today) {
      streak.count = 1; // Reset streak
    }

    streak.lastDate = today;
    this._set(this.KEYS.STREAK, streak);
  }

  // ========== PARENTAL CONTROL ==========

  getParentData() {
    return this._get(this.KEYS.PARENT);
  }

  setParentPin(pin) {
    const data = this.getParentData();
    data.pin = pin;
    data.enabled = true;
    return this._set(this.KEYS.PARENT, data);
  }

  verifyParentPin(pin) {
    const data = this.getParentData();
    return data.pin === pin;
  }

  updateParentData(partial) {
    const current = this.getParentData();
    return this._set(this.KEYS.PARENT, { ...current, ...partial });
  }

  // ========== DATA MANAGEMENT ==========

  exportData() {
    const data = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      sessions: this.getSessions(),
      settings: this.getSettings(),
      profile: this.getProfile(),
      parent: this.getParentData(),
      streak: this._get(this.KEYS.STREAK),
    };
    return JSON.stringify(data, null, 2);
  }

  importData(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (!data.version) throw new Error('Invalid data format');
      
      if (data.sessions) this._set(this.KEYS.SESSIONS, data.sessions);
      if (data.settings) this._set(this.KEYS.SETTINGS, data.settings);
      if (data.profile) this._set(this.KEYS.PROFILE, data.profile);
      if (data.parent) this._set(this.KEYS.PARENT, data.parent);
      if (data.streak) this._set(this.KEYS.STREAK, data.streak);

      return true;
    } catch (e) {
      console.error('StorageManager: Import failed', e);
      return false;
    }
  }

  clearAll() {
    Object.values(this.KEYS).forEach(key => localStorage.removeItem(key));
    this._initDefaults();
  }

  // ========== UTILITIES ==========

  _generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
  }
}

// Singleton
const storage = new StorageManager();
