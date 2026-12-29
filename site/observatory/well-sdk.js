// @coe/well-sdk - Zero-dependency Plugin Contract, Resource Lease Manager & Shared Event/Audio Bus
// Built for jamestrichmond.com (Cloud of Electrons Observatory)

export class ResourceLeaseManager {
  constructor() {
    this._cleanups = new Set();
    this._rafIds = new Set();
    this._timers = new Set();
    this._listeners = [];
    this._audioNodes = new Set();
  }

  raf(fn) {
    let active = true;
    const step = (ts) => {
      if (!active) return;
      fn(ts);
      if (active) {
        const id = requestAnimationFrame(step);
        this._rafIds.add(id);
      }
    };
    const id = requestAnimationFrame(step);
    this._rafIds.add(id);
    const stop = () => {
      active = false;
      this._rafIds.forEach((rid) => cancelAnimationFrame(rid));
      this._rafIds.clear();
    };
    this._cleanups.add(stop);
    return stop;
  }

  interval(fn, ms) {
    const id = setInterval(fn, ms);
    this._timers.add(id);
    return id;
  }

  on(target, event, handler, opts) {
    target.addEventListener(event, handler, opts);
    this._listeners.push({ target, event, handler, opts });
  }

  trackAudio(node) {
    this._audioNodes.add(node);
    return node;
  }

  register(fn) {
    if (typeof fn === 'function') this._cleanups.add(fn);
  }

  stats() {
    return {
      cleanups: this._cleanups.size,
      rafs: this._rafIds.size,
      timers: this._timers.size,
      listeners: this._listeners.length,
      audioNodes: this._audioNodes.size
    };
  }

  releaseAll() {
    for (const id of this._rafIds) {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(id);
    }
    this._rafIds.clear();
    for (const id of this._timers) clearInterval(id);
    this._timers.clear();
    for (const { target, event, handler, opts } of this._listeners) {
      try { target.removeEventListener(event, handler, opts); } catch (_) {}
    }
    this._listeners = [];
    for (const node of this._audioNodes) {
      try { if (typeof node.stop === 'function') node.stop(); } catch (_) {}
      try { if (typeof node.disconnect === 'function') node.disconnect(); } catch (_) {}
    }
    this._audioNodes.clear();
    for (const fn of this._cleanups) {
      try { fn(); } catch (_) {}
    }
    this._cleanups.clear();
  }
}

export class COEBus {
  constructor() {
    this._local = new Map();
    this._audioCtx = null;
    this._masterGain = null;
    this._energy = 0;
  }

  emit(name, detail = {}) {
    if (typeof window !== 'undefined' && window.COE_EVENTS) {
      window.COE_EVENTS.dispatch(name, detail);
    }
    const handlers = this._local.get(name);
    if (handlers) {
      for (const h of handlers) {
        try { h(detail); } catch (err) { console.warn('[COEBus] handler error:', err); }
      }
    }
  }

  on(name, handler) {
    if (!this._local.has(name)) this._local.set(name, new Set());
    this._local.get(name).add(handler);
    return () => this.off(name, handler);
  }

  off(name, handler) {
    const handlers = this._local.get(name);
    if (handlers) handlers.delete(handler);
  }

  announce(text) {
    if (typeof document === 'undefined') return;
    const live = document.getElementById('coe-live');
    if (live) {
      live.textContent = '';
      setTimeout(() => { live.textContent = text; }, 20);
    }
  }

  getAudioContext() {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!this._audioCtx) {
      this._audioCtx = new Ctx();
      this._masterGain = this._audioCtx.createGain();
      this._masterGain.gain.value = 0.35;
      this._masterGain.connect(this._audioCtx.destination);
    }
    if (this._audioCtx.state === 'suspended') {
      this._audioCtx.resume().catch(() => {});
    }
    return { ctx: this._audioCtx, master: this._masterGain };
  }

  setAudioEnergy(value) {
    this._energy = Math.max(0, Math.min(1, Number(value) || 0));
    this.emit('coe:audio-energy', { energy: this._energy });
  }

  getAudioEnergy() {
    return this._energy;
  }
}

export function assertPluginContract(plugin) {
  const required = ['id', 'slug', 'title', 'arm', 'mountObservatory', 'unmount'];
  for (const key of required) {
    if (!(key in plugin)) {
      throw new Error(`Well plugin missing required contract field: ${key}`);
    }
  }
  if (typeof plugin.mountObservatory !== 'function' || typeof plugin.unmount !== 'function') {
    throw new Error(`Well plugin ${plugin.slug} must implement mountObservatory and unmount functions`);
  }
  return true;
}
