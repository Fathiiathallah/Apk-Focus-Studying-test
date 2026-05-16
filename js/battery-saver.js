/**
 * Smart Focus & Study Tracker - Battery Saver Module
 */

class BatterySaver {
  constructor() {
    this.isActive = false;
    this.overlayEl = null;
    this.wakeLock = null;
  }

  activate(timerEl) {
    if (this.isActive) return;
    this.isActive = true;
    
    // Create dark overlay
    this.overlayEl = document.createElement('div');
    this.overlayEl.id = 'batterySaverOverlay';
    this.overlayEl.className = 'battery-overlay';
    this.overlayEl.innerHTML = `
      <div class="battery-overlay-content">
        <div class="battery-overlay-icon">🔋</div>
        <div class="battery-overlay-timer" id="batteryTimer">--:--</div>
        <div class="battery-overlay-score" id="batteryScore">100%</div>
        <p class="battery-overlay-hint">Ketuk 2x untuk keluar</p>
      </div>
    `;
    document.body.appendChild(this.overlayEl);

    // Double tap to exit
    let lastTap = 0;
    this.overlayEl.addEventListener('touchend', (e) => {
      const now = Date.now();
      if (now - lastTap < 300) { this.deactivate(); }
      lastTap = now;
    });
    this.overlayEl.addEventListener('dblclick', () => this.deactivate());

    this._requestWakeLock();
  }

  deactivate() {
    if (!this.isActive) return;
    this.isActive = false;
    if (this.overlayEl) { this.overlayEl.remove(); this.overlayEl = null; }
    this._releaseWakeLock();
  }

  updateDisplay(time, score) {
    if (!this.isActive) return;
    const timerEl = document.getElementById('batteryTimer');
    const scoreEl = document.getElementById('batteryScore');
    if (timerEl) timerEl.textContent = time;
    if (scoreEl) scoreEl.textContent = Math.round(score) + '%';
  }

  async _requestWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        this.wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch(e) { console.warn('Wake Lock not supported'); }
  }

  _releaseWakeLock() {
    if (this.wakeLock) { this.wakeLock.release(); this.wakeLock = null; }
  }

  destroy() { this.deactivate(); }
}
