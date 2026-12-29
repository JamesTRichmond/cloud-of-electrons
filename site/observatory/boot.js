// Cloud of Electrons Observatory Kernel Bootloader
import { COEBus } from './well-sdk.js';
import { PerfGovernor } from './perf-governor.js';
import { ObservatoryPluginHost } from './plugin-host.js';

export function bootObservatory() {
  if (typeof window === 'undefined') return null;
  if (window.COE_OBSERVATORY) return window.COE_OBSERVATORY;

  const bus = new COEBus();
  const governor = new PerfGovernor(bus);
  const host = new ObservatoryPluginHost(bus, governor);

  host.init();
  governor.start();

  // Register on existing COE_EXTENSIONS.realms slot
  const api = {
    bus,
    governor,
    host,
    openWell: (slug) => host.openWell(slug),
    openPalette: () => host.openPalette(),
    close: () => host.close()
  };

  window.COE_OBSERVATORY = api;
  if (window.COE_EXTENSIONS) {
    window.COE_EXTENSIONS.realms = api;
  }

  // Deep-link support: ?well=<slug> opens directly into that well plugin
  const params = new URLSearchParams(window.location.search);
  const requestedWell = params.get('well');
  if (requestedWell) {
    host.openWell(requestedWell);
  }

  // Listen for well-entry events dispatched by the 3D void engine
  if (window.COE_EVENTS) {
    window.COE_EVENTS.on('coe:enter-well', (e) => {
      if (e && e.detail && e.detail.slug) host.openWell(e.detail.slug);
    });
  }

  return api;
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => bootObservatory(), { once: true });
  } else {
    bootObservatory();
  }
}
