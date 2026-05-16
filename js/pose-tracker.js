/**
 * Smart Focus & Study Tracker - Pose Tracker
 * Uses MediaPipe Pose Landmarker for posture detection
 */

class PoseTracker {
  constructor() {
    this.poseLandmarker = null;
    this.isReady = false;
    this.lastResult = null;
    this.callbacks = {
      onPostureGood: null,
      onPostureBad: null,
    };

    // Key landmark indices for posture
    this.LANDMARKS = {
      NOSE: 0,
      LEFT_EYE: 2,
      RIGHT_EYE: 5,
      LEFT_EAR: 7,
      RIGHT_EAR: 8,
      LEFT_SHOULDER: 11,
      RIGHT_SHOULDER: 12,
      LEFT_HIP: 23,
      RIGHT_HIP: 24,
    };

    // Posture thresholds
    this.THRESHOLDS = {
      SLOUCH_ANGLE: 25,      // degrees - neck angle from vertical
      TOO_CLOSE: 0.35,       // face takes up too much of frame = too close
      HEAD_TILT: 20,         // degrees - head tilting to side
    };
  }

  /**
   * Initialize the Pose Landmarker
   * @returns {Promise<boolean>}
   */
  async init() {
    try {
      const { PoseLandmarker, FilesetResolver } = await import(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs'
      );

      const filesetResolver = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
      );

      this.poseLandmarker = await PoseLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
      });

      this.isReady = true;
      console.log('PoseTracker: Initialized successfully');
      return true;
    } catch (err) {
      console.error('PoseTracker: Init failed, trying CPU', err);
      try {
        const { PoseLandmarker, FilesetResolver } = await import(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs'
        );

        const filesetResolver = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
        );

        this.poseLandmarker = await PoseLandmarker.createFromOptions(filesetResolver, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        });

        this.isReady = true;
        console.log('PoseTracker: Initialized with CPU fallback');
        return true;
      } catch (err2) {
        console.error('PoseTracker: CPU fallback also failed', err2);
        return false;
      }
    }
  }

  /**
   * Process a video frame
   * @param {HTMLVideoElement} video
   * @param {number} timestamp
   * @returns {object|null}
   */
  detect(video, timestamp) {
    if (!this.isReady || !this.poseLandmarker) return null;

    try {
      const result = this.poseLandmarker.detectForVideo(video, timestamp);
      this.lastResult = result;

      if (result.landmarks && result.landmarks.length > 0) {
        const landmarks = result.landmarks[0];
        const analysis = this._analyzePosture(landmarks);

        if (analysis.isGoodPosture) {
          if (this.callbacks.onPostureGood) this.callbacks.onPostureGood(analysis);
        } else {
          if (this.callbacks.onPostureBad) this.callbacks.onPostureBad(analysis);
        }

        return analysis;
      }

      return { poseDetected: false };
    } catch (err) {
      return null;
    }
  }

  /**
   * Analyze posture from pose landmarks
   * @private
   */
  _analyzePosture(landmarks) {
    const L = this.LANDMARKS;
    const issues = [];

    // 1. Check slouching - angle between ear, shoulder, and vertical
    const slouchAngle = this._calculateSlouchAngle(landmarks);
    const isSlouching = Math.abs(slouchAngle) > this.THRESHOLDS.SLOUCH_ANGLE;
    if (isSlouching) issues.push('slouching');

    // 2. Check head tilt
    const headTilt = this._calculateHeadTilt(landmarks);
    const isTilted = Math.abs(headTilt) > this.THRESHOLDS.HEAD_TILT;
    if (isTilted) issues.push('head_tilted');

    // 3. Check if too close to screen (face too large in frame)
    const faceSize = this._estimateFaceSize(landmarks);
    const isTooClose = faceSize > this.THRESHOLDS.TOO_CLOSE;
    if (isTooClose) issues.push('too_close');

    // 4. Check shoulder symmetry (leaning to one side)
    const shoulderDiff = this._checkShoulderLevel(landmarks);
    const isLeaning = Math.abs(shoulderDiff) > 0.05;
    if (isLeaning) issues.push('leaning');

    const isGoodPosture = issues.length === 0;

    return {
      poseDetected: true,
      isGoodPosture,
      issues,
      slouchAngle,
      headTilt,
      faceSize,
      shoulderDiff,
      severity: issues.length === 0 ? 'good' : issues.length <= 1 ? 'mild' : 'bad',
    };
  }

  /**
   * Calculate the forward slouch angle
   * Using ear and shoulder positions
   * @private
   */
  _calculateSlouchAngle(landmarks) {
    const L = this.LANDMARKS;

    // Use average of left and right
    const earY = (landmarks[L.LEFT_EAR].y + landmarks[L.RIGHT_EAR].y) / 2;
    const earX = (landmarks[L.LEFT_EAR].x + landmarks[L.RIGHT_EAR].x) / 2;
    const shoulderY = (landmarks[L.LEFT_SHOULDER].y + landmarks[L.RIGHT_SHOULDER].y) / 2;
    const shoulderX = (landmarks[L.LEFT_SHOULDER].x + landmarks[L.RIGHT_SHOULDER].x) / 2;

    // Angle from vertical (ear directly above shoulder = 0 degrees)
    const dx = earX - shoulderX;
    const dy = shoulderY - earY; // Note: y increases downward in screen coords
    const angle = Math.atan2(dx, dy) * (180 / Math.PI);

    return angle;
  }

  /**
   * Calculate head tilt angle (left/right)
   * @private
   */
  _calculateHeadTilt(landmarks) {
    const L = this.LANDMARKS;
    const leftEar = landmarks[L.LEFT_EAR];
    const rightEar = landmarks[L.RIGHT_EAR];

    const dx = rightEar.x - leftEar.x;
    const dy = rightEar.y - leftEar.y;
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);

    return angle;
  }

  /**
   * Estimate face size as proportion of frame
   * @private
   */
  _estimateFaceSize(landmarks) {
    const L = this.LANDMARKS;
    const leftEye = landmarks[L.LEFT_EYE];
    const rightEye = landmarks[L.RIGHT_EYE];

    // Distance between eyes as proxy for face size
    const eyeDistance = Math.sqrt(
      Math.pow(rightEye.x - leftEye.x, 2) +
      Math.pow(rightEye.y - leftEye.y, 2)
    );

    return eyeDistance;
  }

  /**
   * Check if shoulders are level
   * @private
   */
  _checkShoulderLevel(landmarks) {
    const L = this.LANDMARKS;
    return landmarks[L.LEFT_SHOULDER].y - landmarks[L.RIGHT_SHOULDER].y;
  }

  /**
   * Update sensitivity thresholds
   * @param {string} level - 'low', 'medium', 'high'
   */
  setSensitivity(level) {
    switch (level) {
      case 'low':
        this.THRESHOLDS.SLOUCH_ANGLE = 35;
        this.THRESHOLDS.TOO_CLOSE = 0.45;
        this.THRESHOLDS.HEAD_TILT = 30;
        break;
      case 'high':
        this.THRESHOLDS.SLOUCH_ANGLE = 18;
        this.THRESHOLDS.TOO_CLOSE = 0.28;
        this.THRESHOLDS.HEAD_TILT = 15;
        break;
      default: // medium
        this.THRESHOLDS.SLOUCH_ANGLE = 25;
        this.THRESHOLDS.TOO_CLOSE = 0.35;
        this.THRESHOLDS.HEAD_TILT = 20;
    }
  }

  /**
   * Set event callbacks
   */
  on(event, callback) {
    if (this.callbacks.hasOwnProperty(event)) {
      this.callbacks[event] = callback;
    }
  }

  /**
   * Cleanup
   */
  destroy() {
    if (this.poseLandmarker) {
      this.poseLandmarker.close();
      this.poseLandmarker = null;
    }
    this.isReady = false;
  }
}
