/**
 * Smart Focus & Study Tracker - Face Tracker
 * Uses MediaPipe Face Landmarker for face & eye tracking
 */

class FaceTracker {
  constructor() {
    this.faceLandmarker = null;
    this.isReady = false;
    this.isRunning = false;
    this.lastResult = null;
    this.callbacks = {
      onFaceDetected: null,
      onFaceLost: null,
      onGazeChange: null,
      onEyesClosed: null,
    };

    // Gaze smoothing
    this._gazeHistory = [];
    this._gazeHistorySize = 5;

    // Eye landmarks indices (MediaPipe Face Mesh 478 landmarks)
    this.LANDMARKS = {
      // Left eye
      LEFT_EYE_INNER: 133,
      LEFT_EYE_OUTER: 33,
      LEFT_EYE_TOP: 159,
      LEFT_EYE_BOTTOM: 145,
      LEFT_IRIS_CENTER: 468,
      // Right eye
      RIGHT_EYE_INNER: 362,
      RIGHT_EYE_OUTER: 263,
      RIGHT_EYE_TOP: 386,
      RIGHT_EYE_BOTTOM: 374,
      RIGHT_IRIS_CENTER: 473,
      // Nose tip (for head pose reference)
      NOSE_TIP: 1,
      // Face oval points
      CHIN: 152,
      FOREHEAD: 10,
      LEFT_CHEEK: 234,
      RIGHT_CHEEK: 454,
    };
  }

  /**
   * Initialize the Face Landmarker
   * @returns {Promise<boolean>}
   */
  async init() {
    try {
      const { FaceLandmarker, FilesetResolver } = await import(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs'
      );

      const filesetResolver = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
      );

      this.faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
          delegate: 'GPU',
        },
        outputFaceBlendshapes: true,
        runningMode: 'VIDEO',
        numFaces: 1,
      });

      this.isReady = true;
      console.log('FaceTracker: Initialized successfully');
      return true;
    } catch (err) {
      console.error('FaceTracker: Init failed', err);
      // Try CPU fallback
      try {
        const { FaceLandmarker, FilesetResolver } = await import(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/vision_bundle.mjs'
        );

        const filesetResolver = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
        );

        this.faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'CPU',
          },
          outputFaceBlendshapes: true,
          runningMode: 'VIDEO',
          numFaces: 1,
        });

        this.isReady = true;
        console.log('FaceTracker: Initialized with CPU fallback');
        return true;
      } catch (err2) {
        console.error('FaceTracker: CPU fallback also failed', err2);
        return false;
      }
    }
  }

  /**
   * Process a single video frame
   * @param {HTMLVideoElement} video
   * @param {number} timestamp - performance.now()
   * @returns {object|null} Detection result
   */
  detect(video, timestamp) {
    if (!this.isReady || !this.faceLandmarker) return null;

    try {
      const result = this.faceLandmarker.detectForVideo(video, timestamp);
      this.lastResult = result;

      if (result.faceLandmarks && result.faceLandmarks.length > 0) {
        const landmarks = result.faceLandmarks[0];
        const blendshapes = result.faceBlendshapes?.[0]?.categories || [];

        const analysis = this._analyzeFace(landmarks, blendshapes);

        if (this.callbacks.onFaceDetected) {
          this.callbacks.onFaceDetected(analysis);
        }

        return analysis;
      } else {
        if (this.callbacks.onFaceLost) {
          this.callbacks.onFaceLost();
        }
        return { faceDetected: false };
      }
    } catch (err) {
      // Silently handle detection errors during normal operation
      return null;
    }
  }

  /**
   * Analyze face landmarks
   * @private
   */
  _analyzeFace(landmarks, blendshapes) {
    const gaze = this._calculateGaze(landmarks);
    const eyeState = this._getEyeState(landmarks, blendshapes);
    const headPose = this._estimateHeadPose(landmarks);

    // Smooth gaze
    this._gazeHistory.push(gaze);
    if (this._gazeHistory.length > this._gazeHistorySize) {
      this._gazeHistory.shift();
    }
    const smoothedGaze = this._smoothGaze();

    return {
      faceDetected: true,
      gaze: smoothedGaze,
      rawGaze: gaze,
      eyeState,
      headPose,
      landmarks,
    };
  }

  /**
   * Calculate gaze direction from iris positions
   * @private
   */
  _calculateGaze(landmarks) {
    const L = this.LANDMARKS;

    // Left eye
    const leftInner = landmarks[L.LEFT_EYE_INNER];
    const leftOuter = landmarks[L.LEFT_EYE_OUTER];
    const leftIris = landmarks[L.LEFT_IRIS_CENTER];

    // Right eye
    const rightInner = landmarks[L.RIGHT_EYE_INNER];
    const rightOuter = landmarks[L.RIGHT_EYE_OUTER];
    const rightIris = landmarks[L.RIGHT_IRIS_CENTER];

    // Calculate horizontal ratio for each eye (0=outer, 0.5=center, 1=inner)
    const leftEyeWidth = Math.abs(leftInner.x - leftOuter.x);
    const leftIrisRatio = leftEyeWidth > 0 ? (leftIris.x - leftOuter.x) / leftEyeWidth : 0.5;

    const rightEyeWidth = Math.abs(rightInner.x - rightOuter.x);
    const rightIrisRatio = rightEyeWidth > 0 ? (rightIris.x - rightOuter.x) / rightEyeWidth : 0.5;

    // Average both eyes
    const horizontalRatio = (leftIrisRatio + rightIrisRatio) / 2;

    // Vertical: calculate from top/bottom of eye
    const leftTop = landmarks[L.LEFT_EYE_TOP];
    const leftBottom = landmarks[L.LEFT_EYE_BOTTOM];
    const leftEyeHeight = Math.abs(leftTop.y - leftBottom.y);
    const leftVertRatio = leftEyeHeight > 0 ? (leftIris.y - leftTop.y) / leftEyeHeight : 0.5;

    const rightTop = landmarks[L.RIGHT_EYE_TOP];
    const rightBottom = landmarks[L.RIGHT_EYE_BOTTOM];
    const rightEyeHeight = Math.abs(rightTop.y - rightBottom.y);
    const rightVertRatio = rightEyeHeight > 0 ? (rightIris.y - rightTop.y) / rightEyeHeight : 0.5;

    const verticalRatio = (leftVertRatio + rightVertRatio) / 2;

    // Classify direction
    let horizontal = 'center';
    if (horizontalRatio < 0.38) horizontal = 'right'; // mirrored camera
    else if (horizontalRatio > 0.62) horizontal = 'left';

    let vertical = 'center';
    if (verticalRatio < 0.35) vertical = 'up';
    else if (verticalRatio > 0.65) vertical = 'down';

    // Combined direction
    let direction = 'center';
    if (horizontal !== 'center' || vertical !== 'center') {
      direction = vertical !== 'center' ? `${vertical}` : '';
      if (horizontal !== 'center') {
        direction = direction ? `${direction}-${horizontal}` : horizontal;
      }
    }

    return {
      horizontal,
      vertical,
      direction,
      horizontalRatio,
      verticalRatio,
      isCenter: horizontal === 'center' && vertical === 'center',
    };
  }

  /**
   * Determine if eyes are open or closed
   * @private
   */
  _getEyeState(landmarks, blendshapes) {
    // Use blendshapes if available (more accurate)
    const leftBlink = blendshapes.find(b => b.categoryName === 'eyeBlinkLeft');
    const rightBlink = blendshapes.find(b => b.categoryName === 'eyeBlinkRight');

    if (leftBlink && rightBlink) {
      const blinkScore = (leftBlink.score + rightBlink.score) / 2;
      return {
        leftOpen: leftBlink.score < 0.5,
        rightOpen: rightBlink.score < 0.5,
        bothClosed: blinkScore > 0.6,
        blinkScore,
      };
    }

    // Fallback: compute from landmarks
    const L = this.LANDMARKS;
    const leftHeight = Math.abs(landmarks[L.LEFT_EYE_TOP].y - landmarks[L.LEFT_EYE_BOTTOM].y);
    const leftWidth = Math.abs(landmarks[L.LEFT_EYE_INNER].x - landmarks[L.LEFT_EYE_OUTER].x);
    const leftRatio = leftWidth > 0 ? leftHeight / leftWidth : 0;

    const rightHeight = Math.abs(landmarks[L.RIGHT_EYE_TOP].y - landmarks[L.RIGHT_EYE_BOTTOM].y);
    const rightWidth = Math.abs(landmarks[L.RIGHT_EYE_INNER].x - landmarks[L.RIGHT_EYE_OUTER].x);
    const rightRatio = rightWidth > 0 ? rightHeight / rightWidth : 0;

    return {
      leftOpen: leftRatio > 0.15,
      rightOpen: rightRatio > 0.15,
      bothClosed: leftRatio < 0.12 && rightRatio < 0.12,
      blinkScore: 1 - ((leftRatio + rightRatio) / 2) / 0.3,
    };
  }

  /**
   * Estimate head pose direction
   * @private
   */
  _estimateHeadPose(landmarks) {
    const nose = landmarks[this.LANDMARKS.NOSE_TIP];
    const leftCheek = landmarks[this.LANDMARKS.LEFT_CHEEK];
    const rightCheek = landmarks[this.LANDMARKS.RIGHT_CHEEK];
    const chin = landmarks[this.LANDMARKS.CHIN];
    const forehead = landmarks[this.LANDMARKS.FOREHEAD];

    // Horizontal: compare nose position relative to cheeks
    const faceWidth = Math.abs(leftCheek.x - rightCheek.x);
    const noseCenterOffset = faceWidth > 0
      ? (nose.x - (leftCheek.x + rightCheek.x) / 2) / faceWidth
      : 0;

    // Vertical: compare nose position relative to forehead/chin
    const faceHeight = Math.abs(forehead.y - chin.y);
    const noseVertOffset = faceHeight > 0
      ? (nose.y - (forehead.y + chin.y) / 2) / faceHeight
      : 0;

    let yaw = 'center';
    if (noseCenterOffset < -0.08) yaw = 'left';
    else if (noseCenterOffset > 0.08) yaw = 'right';

    let pitch = 'center';
    if (noseVertOffset < -0.05) pitch = 'up';
    else if (noseVertOffset > 0.05) pitch = 'down';

    return { yaw, pitch, noseCenterOffset, noseVertOffset };
  }

  /**
   * Smooth gaze using moving average
   * @private
   */
  _smoothGaze() {
    if (this._gazeHistory.length === 0) {
      return { direction: 'center', isCenter: true, horizontalRatio: 0.5, verticalRatio: 0.5 };
    }

    const avgH = this._gazeHistory.reduce((s, g) => s + g.horizontalRatio, 0) / this._gazeHistory.length;
    const avgV = this._gazeHistory.reduce((s, g) => s + g.verticalRatio, 0) / this._gazeHistory.length;

    let horizontal = 'center';
    if (avgH < 0.38) horizontal = 'right';
    else if (avgH > 0.62) horizontal = 'left';

    let vertical = 'center';
    if (avgV < 0.35) vertical = 'up';
    else if (avgV > 0.65) vertical = 'down';

    let direction = 'center';
    if (horizontal !== 'center' || vertical !== 'center') {
      direction = vertical !== 'center' ? `${vertical}` : '';
      if (horizontal !== 'center') {
        direction = direction ? `${direction}-${horizontal}` : horizontal;
      }
    }

    return {
      horizontal, vertical, direction,
      isCenter: horizontal === 'center' && vertical === 'center',
      horizontalRatio: avgH,
      verticalRatio: avgV,
    };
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
    if (this.faceLandmarker) {
      this.faceLandmarker.close();
      this.faceLandmarker = null;
    }
    this.isReady = false;
    this._gazeHistory = [];
  }
}
