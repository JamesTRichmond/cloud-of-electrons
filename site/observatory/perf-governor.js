// Adaptive FPS & DPR Performance Governor for Cloud of Electrons Observatory

export class PerfGovernor {
  constructor(bus) {
    this.bus = bus;
    this.tier = 'ultra'; // ultra (1.2M target) | high (297k) | balanced (120k) | low (40k) | static
    this.fps = 60;
    this._frames = 0;
    this._lastSample = typeof performance !== 'undefined' ? performance.now() : 0;
    this._running = false;
    this._rafId = null;
  }

  start() {
    if (this._running || typeof requestAnimationFrame !== 'function') return;
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.tier = 'static';
      this.bus.emit('coe:perf-tier', { tier: this.tier, fps: 0 });
      return;
    }
    this._running = true;
    const tick = (now) => {
      if (!this._running) return;
      this._frames += 1;
      const dt = now - this._lastSample;
      if (dt >= 1500) {
        this.fps = Math.round((this._frames * 1000) / dt);
        this._frames = 0;
        this._lastSample = now;
        const prev = this.tier;
        if (this.fps < 24) this.tier = 'low';
        else if (this.fps < 42) this.tier = 'balanced';
        else if (this.fps < 55) this.tier = 'high';
        else this.tier = 'ultra';
        if (this.tier !== prev) {
          this.bus.emit('coe:perf-tier', { tier: this.tier, fps: this.fps });
        }
      }
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  stop() {
    this._running = false;
    if (this._rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  getSnapshot() {
    return {
      tier: this.tier,
      fps: this.fps,
      dpr: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, this.tier === 'low' ? 1 : 2) : 1
    };
  }
}
