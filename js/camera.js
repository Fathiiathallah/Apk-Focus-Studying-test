/**
 * Smart Focus & Study Tracker - Camera Module
 * Handles webcam access and stream management
 */

class CameraManager {
  constructor() {
    this.stream = null;
    this.videoElement = null;
    this.isActive = false;
    this.frameRate = 30;
  }

  /**
   * Initialize camera with front-facing preference
   * @param {HTMLVideoElement} videoEl - The video element to attach stream to
   * @param {number} fps - Desired frame rate
   * @returns {Promise<boolean>}
   */
  async start(videoEl, fps = 30) {
    this.videoElement = videoEl;
    this.frameRate = fps;

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: fps, max: fps },
        },
        audio: false,
      });

      this.videoElement.srcObject = this.stream;
      await this.videoElement.play();
      this.isActive = true;
      return true;
    } catch (err) {
      console.error('CameraManager: Failed to start camera', err);
      this.isActive = false;
      return false;
    }
  }

  /**
   * Stop the camera stream
   */
  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }
    this.isActive = false;
  }

  /**
   * Reduce frame rate for battery saving
   * @param {number} fps
   */
  async setFrameRate(fps) {
    if (!this.stream) return;
    const videoTrack = this.stream.getVideoTracks()[0];
    if (videoTrack) {
      try {
        await videoTrack.applyConstraints({ frameRate: { ideal: fps, max: fps } });
        this.frameRate = fps;
      } catch (e) {
        console.warn('CameraManager: Cannot change frame rate', e);
      }
    }
  }

  /**
   * Check if camera permission is granted
   * @returns {Promise<string>} 'granted', 'denied', or 'prompt'
   */
  async checkPermission() {
    try {
      const result = await navigator.permissions.query({ name: 'camera' });
      return result.state;
    } catch {
      return 'prompt';
    }
  }

  /**
   * Get current video dimensions
   * @returns {{width: number, height: number}}
   */
  getDimensions() {
    if (!this.videoElement) return { width: 0, height: 0 };
    return {
      width: this.videoElement.videoWidth,
      height: this.videoElement.videoHeight,
    };
  }
}
