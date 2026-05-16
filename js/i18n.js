/**
 * Smart Focus & Study Tracker - Internationalization (i18n)
 * Supports: Bahasa Indonesia (id) & English (en)
 */

const translations = {
  id: {
    // ---- Navigation ----
    nav_home: 'Beranda',
    nav_session: 'Sesi',
    nav_history: 'Riwayat',
    nav_settings: 'Pengaturan',
    nav_parent: 'Orang Tua',

    // ---- Home Page ----
    greeting_morning: 'Selamat Pagi',
    greeting_afternoon: 'Selamat Siang',
    greeting_evening: 'Selamat Sore',
    greeting_night: 'Selamat Malam',
    home_subtitle: 'Siap untuk belajar hari ini?',
    home_start_session: 'Mulai Sesi Belajar',
    home_today_stats: 'Statistik Hari Ini',
    home_focus_time: 'Waktu Fokus',
    home_sessions: 'Sesi',
    home_avg_score: 'Skor Rata-rata',
    home_streak: 'Streak',
    home_days: 'hari',
    home_hours: 'jam',
    home_minutes: 'menit',
    home_recent_sessions: 'Sesi Terakhir',
    home_no_sessions: 'Belum ada sesi hari ini. Mulai belajar sekarang!',
    home_quick_tips: 'Tips Cepat',
    home_tip_1: 'Letakkan HP di samping buku, menghadap wajahmu',
    home_tip_2: 'Pastikan pencahayaan cukup untuk deteksi wajah',
    home_tip_3: 'Duduk tegak untuk postur yang baik',

    // ---- Study Session ----
    session_setup_title: 'Atur Sesi Belajar',
    session_duration: 'Durasi Fokus',
    session_break: 'Durasi Istirahat',
    session_subject: 'Mata Pelajaran',
    session_subject_placeholder: 'Contoh: Matematika, Fisika...',
    session_features: 'Fitur Aktif',
    session_face_tracking: 'Pelacakan Wajah & Mata',
    session_posture: 'Deteksi Postur',
    session_battery_saver: 'Mode Hemat Baterai',
    session_start: 'Mulai Fokus',
    session_focus_time: 'Waktu Fokus',
    session_break_time: 'Waktu Istirahat',
    session_focus_score: 'Skor Fokus',
    session_status_focused: 'Fokus',
    session_status_distracted: 'Terdistraksi',
    session_status_sleeping: 'Tertidur',
    session_status_absent: 'Tidak Terdeteksi',
    session_status_good_posture: 'Postur Baik',
    session_status_bad_posture: 'Perbaiki Postur!',
    session_pause: 'Jeda',
    session_resume: 'Lanjutkan',
    session_stop: 'Selesai',
    session_pomodoro: 'Pomodoro ke-',
    session_camera_permission: 'Izin kamera diperlukan untuk pelacakan wajah',
    session_grant_permission: 'Izinkan Kamera',
    session_complete_title: 'Sesi Selesai! 🎉',
    session_complete_duration: 'Durasi Total',
    session_complete_focus: 'Rata-rata Fokus',
    session_complete_distractions: 'Total Distraksi',
    session_complete_posture_alerts: 'Peringatan Postur',
    session_save: 'Simpan & Kembali',

    // ---- Alerts ----
    alert_distraction: 'Hey! Tetap fokus ke belajarmu! 📚',
    alert_sleeping: 'Bangun! Kamu terdeteksi tertidur! ⏰',
    alert_absent: 'Kembali ke meja belajar! 🪑',
    alert_posture: 'Duduk tegak! Jaga posturmu! 🧘',
    alert_break_start: 'Waktunya istirahat! Rilekskan matamu 😌',
    alert_break_end: 'Istirahat selesai! Ayo lanjut belajar 💪',

    // ---- History ----
    history_title: 'Riwayat Belajar',
    history_this_week: 'Minggu Ini',
    history_total_hours: 'Total Jam',
    history_avg_focus: 'Rata-rata Fokus',
    history_sessions_count: 'Jumlah Sesi',
    history_best_day: 'Hari Terbaik',
    history_weekly_chart: 'Grafik Mingguan',
    history_session_list: 'Daftar Sesi',
    history_no_data: 'Belum ada data. Mulai sesi belajar pertamamu!',
    history_delete: 'Hapus',
    history_delete_confirm: 'Yakin ingin menghapus sesi ini?',
    history_calendar: 'Kalender Aktivitas',

    // ---- Settings ----
    settings_title: 'Pengaturan',
    settings_profile: 'Profil',
    settings_name: 'Nama',
    settings_name_placeholder: 'Masukkan namamu',
    settings_timer: 'Timer',
    settings_default_focus: 'Durasi Fokus Default',
    settings_default_break: 'Durasi Istirahat Default',
    settings_long_break: 'Istirahat Panjang',
    settings_long_break_interval: 'Setiap berapa sesi',
    settings_detection: 'Deteksi',
    settings_sensitivity: 'Sensitivitas',
    settings_sensitivity_low: 'Rendah',
    settings_sensitivity_medium: 'Sedang',
    settings_sensitivity_high: 'Tinggi',
    settings_alarm: 'Alarm',
    settings_alarm_volume: 'Volume',
    settings_alarm_vibration: 'Getaran',
    settings_appearance: 'Tampilan',
    settings_dark_mode: 'Mode Gelap',
    settings_language: 'Bahasa',
    settings_data: 'Data',
    settings_export: 'Ekspor Data',
    settings_import: 'Impor Data',
    settings_clear: 'Hapus Semua Data',
    settings_clear_confirm: 'Yakin ingin menghapus semua data? Tindakan ini tidak bisa dibatalkan.',
    settings_about: 'Tentang Aplikasi',
    settings_version: 'Versi',

    // ---- Parental Control ----
    parent_title: 'Mode Orang Tua',
    parent_login: 'Masukkan PIN',
    parent_login_btn: 'Masuk',
    parent_pin_placeholder: '4-digit PIN',
    parent_set_pin: 'Buat PIN',
    parent_set_pin_desc: 'Buat PIN 4 digit untuk mengakses Mode Orang Tua',
    parent_dashboard: 'Dashboard',
    parent_child_report: 'Laporan Anak',
    parent_today_summary: 'Ringkasan Hari Ini',
    parent_focus_hours: 'jam fokus belajar',
    parent_report_text: 'Hari ini anak Anda berhasil fokus belajar',
    parent_without_distraction: 'tanpa banyak distraksi',
    parent_weekly_trend: 'Tren Mingguan',
    parent_schedule: 'Jadwal Belajar',
    parent_schedule_desc: 'Atur jam-jam wajib belajar',
    parent_add_schedule: 'Tambah Jadwal',
    parent_logout: 'Keluar',
    parent_wrong_pin: 'PIN salah!',

    // ---- Common ----
    cancel: 'Batal',
    confirm: 'Konfirmasi',
    save: 'Simpan',
    delete: 'Hapus',
    close: 'Tutup',
    loading: 'Memuat...',
    error: 'Terjadi kesalahan',
    success: 'Berhasil!',
    mon: 'Sen',
    tue: 'Sel',
    wed: 'Rab',
    thu: 'Kam',
    fri: 'Jum',
    sat: 'Sab',
    sun: 'Min',
  },

  en: {
    // ---- Navigation ----
    nav_home: 'Home',
    nav_session: 'Session',
    nav_history: 'History',
    nav_settings: 'Settings',
    nav_parent: 'Parent',

    // ---- Home Page ----
    greeting_morning: 'Good Morning',
    greeting_afternoon: 'Good Afternoon',
    greeting_evening: 'Good Evening',
    greeting_night: 'Good Night',
    home_subtitle: 'Ready to study today?',
    home_start_session: 'Start Study Session',
    home_today_stats: 'Today\'s Stats',
    home_focus_time: 'Focus Time',
    home_sessions: 'Sessions',
    home_avg_score: 'Avg Score',
    home_streak: 'Streak',
    home_days: 'days',
    home_hours: 'hrs',
    home_minutes: 'min',
    home_recent_sessions: 'Recent Sessions',
    home_no_sessions: 'No sessions today. Start studying now!',
    home_quick_tips: 'Quick Tips',
    home_tip_1: 'Place your phone beside your book, facing you',
    home_tip_2: 'Ensure good lighting for face detection',
    home_tip_3: 'Sit upright for good posture',

    // ---- Study Session ----
    session_setup_title: 'Setup Study Session',
    session_duration: 'Focus Duration',
    session_break: 'Break Duration',
    session_subject: 'Subject',
    session_subject_placeholder: 'e.g., Math, Physics...',
    session_features: 'Active Features',
    session_face_tracking: 'Face & Eye Tracking',
    session_posture: 'Posture Detection',
    session_battery_saver: 'Battery Saver Mode',
    session_start: 'Start Focus',
    session_focus_time: 'Focus Time',
    session_break_time: 'Break Time',
    session_focus_score: 'Focus Score',
    session_status_focused: 'Focused',
    session_status_distracted: 'Distracted',
    session_status_sleeping: 'Sleeping',
    session_status_absent: 'Not Detected',
    session_status_good_posture: 'Good Posture',
    session_status_bad_posture: 'Fix Posture!',
    session_pause: 'Pause',
    session_resume: 'Resume',
    session_stop: 'End',
    session_pomodoro: 'Pomodoro #',
    session_camera_permission: 'Camera permission is required for face tracking',
    session_grant_permission: 'Allow Camera',
    session_complete_title: 'Session Complete! 🎉',
    session_complete_duration: 'Total Duration',
    session_complete_focus: 'Average Focus',
    session_complete_distractions: 'Total Distractions',
    session_complete_posture_alerts: 'Posture Alerts',
    session_save: 'Save & Return',

    // ---- Alerts ----
    alert_distraction: 'Hey! Stay focused on your study! 📚',
    alert_sleeping: 'Wake up! You seem to be sleeping! ⏰',
    alert_absent: 'Come back to your desk! 🪑',
    alert_posture: 'Sit up straight! Mind your posture! 🧘',
    alert_break_start: 'Time for a break! Rest your eyes 😌',
    alert_break_end: 'Break is over! Let\'s continue studying 💪',

    // ---- History ----
    history_title: 'Study History',
    history_this_week: 'This Week',
    history_total_hours: 'Total Hours',
    history_avg_focus: 'Avg Focus',
    history_sessions_count: 'Sessions',
    history_best_day: 'Best Day',
    history_weekly_chart: 'Weekly Chart',
    history_session_list: 'Session List',
    history_no_data: 'No data yet. Start your first study session!',
    history_delete: 'Delete',
    history_delete_confirm: 'Are you sure you want to delete this session?',
    history_calendar: 'Activity Calendar',

    // ---- Settings ----
    settings_title: 'Settings',
    settings_profile: 'Profile',
    settings_name: 'Name',
    settings_name_placeholder: 'Enter your name',
    settings_timer: 'Timer',
    settings_default_focus: 'Default Focus Duration',
    settings_default_break: 'Default Break Duration',
    settings_long_break: 'Long Break',
    settings_long_break_interval: 'Every N sessions',
    settings_detection: 'Detection',
    settings_sensitivity: 'Sensitivity',
    settings_sensitivity_low: 'Low',
    settings_sensitivity_medium: 'Medium',
    settings_sensitivity_high: 'High',
    settings_alarm: 'Alarm',
    settings_alarm_volume: 'Volume',
    settings_alarm_vibration: 'Vibration',
    settings_appearance: 'Appearance',
    settings_dark_mode: 'Dark Mode',
    settings_language: 'Language',
    settings_data: 'Data',
    settings_export: 'Export Data',
    settings_import: 'Import Data',
    settings_clear: 'Clear All Data',
    settings_clear_confirm: 'Are you sure you want to clear all data? This action cannot be undone.',
    settings_about: 'About',
    settings_version: 'Version',

    // ---- Parental Control ----
    parent_title: 'Parental Control',
    parent_login: 'Enter PIN',
    parent_login_btn: 'Login',
    parent_pin_placeholder: '4-digit PIN',
    parent_set_pin: 'Create PIN',
    parent_set_pin_desc: 'Create a 4-digit PIN to access Parental Control',
    parent_dashboard: 'Dashboard',
    parent_child_report: 'Child Report',
    parent_today_summary: 'Today\'s Summary',
    parent_focus_hours: 'hours of focused study',
    parent_report_text: 'Today your child studied for',
    parent_without_distraction: 'without much distraction',
    parent_weekly_trend: 'Weekly Trend',
    parent_schedule: 'Study Schedule',
    parent_schedule_desc: 'Set mandatory study hours',
    parent_add_schedule: 'Add Schedule',
    parent_logout: 'Logout',
    parent_wrong_pin: 'Wrong PIN!',

    // ---- Common ----
    cancel: 'Cancel',
    confirm: 'Confirm',
    save: 'Save',
    delete: 'Delete',
    close: 'Close',
    loading: 'Loading...',
    error: 'An error occurred',
    success: 'Success!',
    mon: 'Mon',
    tue: 'Tue',
    wed: 'Wed',
    thu: 'Thu',
    fri: 'Fri',
    sat: 'Sat',
    sun: 'Sun',
  }
};

class I18n {
  constructor() {
    this.currentLang = localStorage.getItem('sf_language') || 'id';
  }

  /**
   * Get translated string by key
   * @param {string} key - Translation key
   * @param {object} params - Optional replacement parameters {key: value}
   * @returns {string}
   */
  t(key, params = {}) {
    let text = translations[this.currentLang]?.[key] 
      || translations['id']?.[key] 
      || key;

    // Replace placeholders like {{name}}
    Object.keys(params).forEach(param => {
      text = text.replace(new RegExp(`{{${param}}}`, 'g'), params[param]);
    });

    return text;
  }

  /**
   * Switch language
   * @param {string} lang - 'id' or 'en'
   */
  setLanguage(lang) {
    if (translations[lang]) {
      this.currentLang = lang;
      localStorage.setItem('sf_language', lang);
      this.updateAllElements();
      document.documentElement.lang = lang;
    }
  }

  /**
   * Get current language
   * @returns {string}
   */
  getLanguage() {
    return this.currentLang;
  }

  /**
   * Toggle between id and en
   */
  toggleLanguage() {
    const newLang = this.currentLang === 'id' ? 'en' : 'id';
    this.setLanguage(newLang);
  }

  /**
   * Update all elements with data-i18n attribute
   */
  updateAllElements() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      el.textContent = this.t(key);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      el.placeholder = this.t(key);
    });

    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      const key = el.getAttribute('data-i18n-title');
      el.title = this.t(key);
    });

    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
      const key = el.getAttribute('data-i18n-aria');
      el.setAttribute('aria-label', this.t(key));
    });
  }

  /**
   * Get time-based greeting
   * @returns {string}
   */
  getGreeting() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 11) return this.t('greeting_morning');
    if (hour >= 11 && hour < 15) return this.t('greeting_afternoon');
    if (hour >= 15 && hour < 18) return this.t('greeting_evening');
    return this.t('greeting_night');
  }
}

// Singleton
const i18n = new I18n();
