/**
 * Smart Focus & Study Tracker - App Core
 * Session orchestration: ties together all modules
 */

// ===== INSTANCES =====
const camera = new CameraManager();
const faceTracker = new FaceTracker();
const poseTracker = new PoseTracker();
const focusEngine = new FocusEngine();
const pomodoro = new PomodoroTimer();
const alarm = new AlarmManager();
const batterySaver = new BatterySaver();

// ===== STATE =====
let sessionConfig = { focusMin: 25, breakMin: 5, subject: '', faceEnabled: true, postureEnabled: true, batteryEnabled: false };
let isSessionActive = false;
let animFrameId = null;
let poseFrameCount = 0;
const CIRCUMFERENCE = 2 * Math.PI * 100; // 628.32

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initLanguage();
  loadSettingsToUI();
});

function initTheme() {
  const s = storage.getSettings();
  document.documentElement.setAttribute('data-theme', s.darkMode ? 'dark' : 'light');
}

function initLanguage() {
  const s = storage.getSettings();
  i18n.setLanguage(s.language || 'id');
  document.documentElement.lang = i18n.getLanguage();
}

function loadSettingsToUI() {
  const s = storage.getSettings();
  document.getElementById('focusDurationVal').textContent = s.focusDuration || 25;
  document.getElementById('breakDurationVal').textContent = s.breakDuration || 5;
  sessionConfig.focusMin = s.focusDuration || 25;
  sessionConfig.breakMin = s.breakDuration || 5;
  document.getElementById('toggleFace').checked = s.faceTracking !== false;
  document.getElementById('togglePosture').checked = s.postureDetection !== false;
  document.getElementById('toggleBattery').checked = s.batterySaver || false;
}

// ===== DURATION ADJUST =====
function adjustDuration(type, delta) {
  const el = document.getElementById(type === 'focus' ? 'focusDurationVal' : 'breakDurationVal');
  let val = parseInt(el.textContent) + delta;
  if (type === 'focus') val = Math.max(5, Math.min(120, val));
  else val = Math.max(1, Math.min(30, val));
  el.textContent = val;
  if (type === 'focus') sessionConfig.focusMin = val;
  else sessionConfig.breakMin = val;
}

function toggleCameraSize() {
  document.getElementById('cameraPreview').classList.toggle('expanded');
}

// ===== START SESSION =====
async function startSession() {
  sessionConfig.subject = document.getElementById('subjectInput').value.trim();
  sessionConfig.faceEnabled = document.getElementById('toggleFace').checked;
  sessionConfig.postureEnabled = document.getElementById('togglePosture').checked;
  sessionConfig.batteryEnabled = document.getElementById('toggleBattery').checked;

  // Show loading
  document.getElementById('loadingOverlay').style.display = 'flex';

  // Init alarm (requires user gesture)
  alarm.init();
  const s = storage.getSettings();
  alarm.setVolume(s.alarmVolume || 0.7);
  alarm.setVibration(s.alarmVibration !== false);

  // Init camera if tracking enabled
  if (sessionConfig.faceEnabled || sessionConfig.postureEnabled) {
    const videoEl = document.getElementById('cameraVideo');
    const ok = await camera.start(videoEl);
    if (!ok) {
      document.getElementById('loadingOverlay').style.display = 'none';
      showToast(i18n.t('session_camera_permission'), 'error');
      return;
    }
  }

  // Init AI trackers
  if (sessionConfig.faceEnabled) await faceTracker.init();
  if (sessionConfig.postureEnabled) await poseTracker.init();

  // Configure sensitivity
  const sensitivity = s.sensitivity || 'medium';
  focusEngine.setSensitivity(sensitivity);
  if (sessionConfig.postureEnabled) poseTracker.setSensitivity(sensitivity);

  // Configure pomodoro
  pomodoro.configure({ focusMinutes: sessionConfig.focusMin, breakMinutes: sessionConfig.breakMin });

  // Wire callbacks
  setupCallbacks();

  // Switch UI
  document.getElementById('setupPhase').style.display = 'none';
  document.getElementById('activePhase').classList.add('visible');
  document.getElementById('bottomNav').style.display = 'none';
  document.getElementById('loadingOverlay').style.display = 'none';

  // Set initial timer display
  document.getElementById('timerDisplay').textContent = pomodoro.getFormattedTime();
  document.getElementById('timerProgress').style.strokeDasharray = CIRCUMFERENCE;
  document.getElementById('timerProgress').style.strokeDashoffset = '0';

  // Start!
  isSessionActive = true;
  focusEngine.reset();
  pomodoro.start();

  // Battery saver
  if (sessionConfig.batteryEnabled) {
    batterySaver.activate();
    camera.setFrameRate(10);
  }

  // Start detection loop
  startDetectionLoop();
}

// ===== CALLBACKS =====
function setupCallbacks() {
  // Pomodoro
  pomodoro.on('onTick', (data) => {
    document.getElementById('timerDisplay').textContent = data.time;
    const offset = CIRCUMFERENCE - (data.progress / 100) * CIRCUMFERENCE;
    document.getElementById('timerProgress').style.strokeDashoffset = offset;
    document.getElementById('timerPhase').textContent = data.isBreak ? i18n.t('session_break_time') : i18n.t('session_focus_time');

    if (batterySaver.isActive) {
      batterySaver.updateDisplay(data.time, focusEngine.focusScore);
    }
  });

  pomodoro.on('onBreakStart', (isLong) => {
    alarm.playNotification();
    showAlertBanner(i18n.t('alert_break_start'), 'info');
    document.getElementById('timerPhase').textContent = i18n.t('session_break_time');
  });

  pomodoro.on('onBreakEnd', () => {
    alarm.playNotification();
    showAlertBanner(i18n.t('alert_break_end'), 'info');
  });

  pomodoro.on('onPomodoroComplete', (count) => {
    document.getElementById('timerPomodoro').textContent = i18n.t('session_pomodoro') + count;
  });

  // Focus Engine
  focusEngine.on('onDistracted', () => updateFocusStatus('distracted'));
  focusEngine.on('onSleeping', () => updateFocusStatus('sleeping'));
  focusEngine.on('onAbsent', () => updateFocusStatus('absent'));
  focusEngine.on('onFocused', () => updateFocusStatus('focused'));

  focusEngine.on('onAlarmTrigger', ({ level, reason }) => {
    alarm.play(level, reason);
    const msgs = {
      distraction: i18n.t('alert_distraction'),
      sleeping: i18n.t('alert_sleeping'),
      absent: i18n.t('alert_absent'),
      posture: i18n.t('alert_posture'),
    };
    const type = level >= 2 ? 'danger' : 'warning';
    showAlertBanner(msgs[reason] || '', type);
  });

  focusEngine.on('onScoreChange', (score) => {
    const el = document.getElementById('focusScoreValue');
    const fill = document.getElementById('focusScoreFill');
    const rounded = Math.round(score);
    el.textContent = rounded + '%';
    fill.style.width = rounded + '%';
    el.className = 'focus-score-value ' + (rounded >= 70 ? 'high' : rounded >= 40 ? 'medium' : 'low');
    document.getElementById('distractionCount').textContent = focusEngine.totalDistractions;
  });

  focusEngine.on('onPostureAlert', () => {
    document.getElementById('postureStatus').textContent = '⚠️';
    setTimeout(() => {
      if (focusEngine.postureStatus === 'good') document.getElementById('postureStatus').textContent = '✅';
    }, 5000);
  });
}

// ===== FOCUS STATUS UI =====
function updateFocusStatus(status) {
  const badge = document.getElementById('focusStatusBadge');
  const icon = document.getElementById('focusStatusIcon');
  const text = document.getElementById('focusStatusText');

  badge.className = 'focus-status-badge ' + status;
  const map = {
    focused:    { icon: '👁️', key: 'session_status_focused' },
    distracted: { icon: '⚠️', key: 'session_status_distracted' },
    sleeping:   { icon: '😴', key: 'session_status_sleeping' },
    absent:     { icon: '🚫', key: 'session_status_absent' },
  };
  icon.textContent = map[status].icon;
  text.textContent = i18n.t(map[status].key);
}

// ===== DETECTION LOOP =====
function startDetectionLoop() {
  const video = document.getElementById('cameraVideo');

  function loop() {
    if (!isSessionActive) return;

    const ts = performance.now();
    let faceResult = null;
    let poseResult = null;

    // Only track during focus periods (not break)
    if (!pomodoro.isBreak) {
      if (sessionConfig.faceEnabled && faceTracker.isReady) {
        faceResult = faceTracker.detect(video, ts);
      }

      // Pose detection every 3rd frame to save CPU
      poseFrameCount++;
      if (sessionConfig.postureEnabled && poseTracker.isReady && poseFrameCount % 3 === 0) {
        poseResult = poseTracker.detect(video, ts);
      }

      focusEngine.update(faceResult, poseResult);
    }

    animFrameId = requestAnimationFrame(loop);
  }

  animFrameId = requestAnimationFrame(loop);
}

// ===== PAUSE / STOP =====
function togglePause() {
  const btn = document.getElementById('pauseBtn');
  if (pomodoro.isPaused) {
    pomodoro.resume();
    btn.querySelector('span').textContent = i18n.t('session_pause');
  } else {
    pomodoro.pause();
    btn.querySelector('span').textContent = i18n.t('session_resume');
  }
}

function stopSession() {
  isSessionActive = false;
  if (animFrameId) cancelAnimationFrame(animFrameId);
  pomodoro.stop();
  camera.stop();
  alarm.stop();
  batterySaver.deactivate();

  // Gather results
  const summary = focusEngine.getSummary();
  const totalMin = pomodoro.getTotalFocusMinutes();

  // Save session
  storage.addSession({
    subject: sessionConfig.subject || 'Study Session',
    duration: totalMin,
    avgFocusScore: summary.avgFocusScore,
    totalDistractions: summary.totalDistractions,
    postureAlerts: summary.totalPostureAlerts,
    pomodoroCount: pomodoro.pomodoroCount,
  });

  // Show complete
  document.getElementById('activePhase').classList.remove('visible');
  document.getElementById('completePhase').classList.add('visible');
  document.getElementById('completeDuration').textContent = totalMin + ' ' + i18n.t('home_minutes');
  document.getElementById('completeFocus').textContent = summary.avgFocusScore + '%';
  document.getElementById('completeDistractions').textContent = summary.totalDistractions;
  document.getElementById('completePosture').textContent = summary.totalPostureAlerts;
  document.getElementById('bottomNav').style.display = '';

  // Cleanup
  faceTracker.destroy();
  poseTracker.destroy();
}

// ===== ALERT BANNER =====
function showAlertBanner(msg, type = 'warning') {
  const el = document.getElementById('alertBanner');
  el.textContent = msg;
  el.className = 'alert-banner ' + type + ' visible';
  setTimeout(() => el.classList.remove('visible'), 4000);
}

// ===== TOAST =====
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span class="toast-message">${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.classList.add('toast-exit'); setTimeout(() => toast.remove(), 300); }, 3000);
}
