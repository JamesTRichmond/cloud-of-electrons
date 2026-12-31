// Observatory V2 Plugin Host, Interactive Spiral-Arm Radar & Cmd+K Command Palette
import { assertPluginContract } from './well-sdk.js';
import { resolveWellPlugin, listWellPlugins } from '../wells-plugins/registry.js';

const ARM_FILTERS = ['All 19', 'Central', 'Starboard', 'Port'];

// Coordinates normalized to SVG 680x190 radar minimap
export const RADAR_COORDS = {
  meditation: [340, 95, 'Central'],
  poetry: [396, 82, 'Starboard'],
  otter: [442, 114, 'Starboard'],
  fallout: [492, 134, 'Starboard'],
  cyber: [534, 70, 'Starboard'],
  history: [472, 46, 'Starboard'],
  inventions: [576, 122, 'Starboard'],
  sales: [604, 58, 'Starboard'],
  fermentation: [638, 108, 'Starboard'],
  lordai: [284, 86, 'Port'],
  music: [240, 124, 'Port'],
  fog: [204, 60, 'Port'],
  games: [162, 128, 'Port'],
  swarm: [130, 72, 'Port'],
  agents: [192, 150, 'Port'],
  homestead: [98, 116, 'Port'],
  preincarnation: [66, 70, 'Port'],
  streamkill: [88, 154, 'Port'],
  absurd: [42, 128, 'Port']
};

export function renderRadarSvg(activeSlug = '') {
  const dots = Object.entries(RADAR_COORDS).map(([slug, [x, y, arm]]) => {
    const isAct = slug === activeSlug;
    const isPort = arm === 'Port';
    const color = isAct ? '#F4EFE6' : isPort ? '#5EEAD4' : '#FAD685';
    return `
      <g class="coe-radar-node" data-slug="${slug}" style="cursor:pointer;" tabindex="0" role="button" aria-label="Warp to ${slug}">
        <title>/wells/${slug} (${arm})</title>
        ${isAct ? `<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="${color}" stroke-width="1.2" opacity="0.7"/>` : ''}
        <circle cx="${x}" cy="${y}" r="${isAct ? 6 : 4.2}" fill="${color}"/>
        <text x="${x}" y="${y - 9}" fill="${isAct ? '#FFFFFF' : '#D4CEC2'}" font-family="JetBrains Mono, monospace" font-size="9" text-anchor="middle">${slug}</text>
      </g>
    `;
  }).join('');

  return `
    <svg viewBox="0 0 680 185" width="100%" role="img" aria-label="Twin spiral-arm Observatory radar minimap">
      <ellipse cx="340" cy="95" rx="310" ry="74" fill="none" stroke="rgba(244,239,230,0.08)" stroke-width="1"/>
      <ellipse cx="340" cy="95" rx="205" ry="48" fill="none" stroke="rgba(244,239,230,0.08)" stroke-width="1"/>
      <ellipse cx="340" cy="95" rx="100" ry="24" fill="none" stroke="rgba(250,214,133,0.16)" stroke-width="1"/>
      <path d="M 340 95 Q 420 55 534 70 T 638 108" fill="none" stroke="rgba(250,214,133,0.38)" stroke-width="1.6"/>
      <path d="M 340 95 Q 250 130 162 128 T 42 128" fill="none" stroke="rgba(94,234,212,0.38)" stroke-width="1.6"/>
      <text x="580" y="24" fill="#FAD685" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">Starboard Perseus</text>
      <text x="108" y="24" fill="#7CF2DF" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">Port Orion</text>
      ${dots}
    </svg>
  `;
}

export class ObservatoryPluginHost {
  constructor(bus, governor) {
    this.bus = bus;
    this.governor = governor;
    this.activePlugin = null;
    this._mounted = false;
    this._reducedOverride = false;
    this._recent = [];
  }

  init() {
    if (this._mounted || typeof document === 'undefined') return;
    this._mounted = true;

    if (!document.getElementById('coe-obs-css')) {
      const link = document.createElement('link');
      link.id = 'coe-obs-css';
      link.rel = 'stylesheet';
      link.href = 'observatory/observatory.css';
      document.head.appendChild(link);
    }

    const trigger = document.createElement('button');
    trigger.id = 'coe-obs-btn';
    trigger.type = 'button';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.innerHTML = '<span>Observatory · 19 Wells</span><span class="coe-kbd">Cmd+K</span>';
    document.body.appendChild(trigger);

    const dock = document.createElement('section');
    dock.id = 'coe-plugin-dock';
    dock.setAttribute('role', 'dialog');
    dock.setAttribute('aria-modal', 'true');
    dock.setAttribute('aria-label', 'Cloud of Electrons Observatory Plugin Dock');
    dock.innerHTML = `
      <div class="coe-dock-head">
        <div>
          <h2 class="coe-dock-title" id="coe-dock-title">Observatory Command Palette</h2>
          <div class="coe-dock-arm" id="coe-dock-arm">19 Live Gravity Wells · Twin Spiral-Arm Micro-Engine</div>
        </div>
        <div class="coe-dock-actions">
          <button class="coe-act" id="coe-dock-home" type="button">All 19 Wells</button>
          <button class="coe-act coe-act-teal" id="coe-dock-copy" type="button" style="display:none;">Copy Deep Link</button>
          <a class="coe-act" id="coe-dock-ssr" href="wells/">Static Atlas</a>
          <button class="coe-act" id="coe-dock-close" type="button" aria-label="Close Observatory Dock">Esc</button>
        </div>
      </div>
      <div class="coe-dock-body" id="coe-dock-body"></div>
      <div class="coe-dock-foot">
        <span id="coe-dock-perf">Kernel: Active · Tier: ultra · 100% Client-Side</span>
        <div style="display:flex;gap:12px;align-items:center;">
          <button class="coe-pill" id="coe-dock-motion" type="button">Motion: Standard</button>
          <span>Cmd+K toggle · Esc eject</span>
        </div>
      </div>
    `;
    document.body.appendChild(dock);

    this.trigger = trigger;
    this.dock = dock;
    this.titleEl = dock.querySelector('#coe-dock-title');
    this.armEl = dock.querySelector('#coe-dock-arm');
    this.bodyEl = dock.querySelector('#coe-dock-body');
    this.ssrLink = dock.querySelector('#coe-dock-ssr');
    this.copyBtn = dock.querySelector('#coe-dock-copy');
    this.perfEl = dock.querySelector('#coe-dock-perf');
    this.motionBtn = dock.querySelector('#coe-dock-motion');

    trigger.addEventListener('click', () => this.openPalette());
    dock.querySelector('#coe-dock-home').addEventListener('click', () => this.openPalette());
    dock.querySelector('#coe-dock-close').addEventListener('click', () => this.close());
    this.copyBtn.addEventListener('click', () => {
      if (!this.activePlugin) return;
      const url = `${window.location.origin}/?well=${this.activePlugin.slug}`;
      if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
      this.copyBtn.textContent = 'Copied!';
      setTimeout(() => { this.copyBtn.textContent = 'Copy Deep Link'; }, 1400);
    });

    this.motionBtn.addEventListener('click', () => {
      this._reducedOverride = !this._reducedOverride;
      this.motionBtn.textContent = this._reducedOverride ? 'Motion: Calm' : 'Motion: Standard';
      this.motionBtn.classList.toggle('sel', this._reducedOverride);
      this.bus.emit('coe:motion-override', { calm: this._reducedOverride });
    });

    window.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (this.dock.classList.contains('open')) this.close();
        else this.openPalette();
      } else if (e.key === 'Escape' && this.dock.classList.contains('open')) {
        e.preventDefault();
        this.close();
      }
    });

    this.bus.on('coe:perf-tier', ({ tier, fps }) => {
      if (this.perfEl) this.perfEl.textContent = `Kernel: Active · Tier: ${tier} (${fps} FPS) · 100% Client-Side`;
    });
  }

  _bindRadar(container) {
    container.querySelectorAll('.coe-radar-node').forEach((node) => {
      const go = () => this.openWell(node.getAttribute('data-slug'));
      node.addEventListener('click', go);
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
      });
    });
  }

  openPalette() {
    this._unmountActive();
    this.dock.classList.add('open');
    this.trigger.setAttribute('aria-expanded', 'true');
    this.titleEl.textContent = 'Observatory Command Palette';
    this.armEl.textContent = '19 Live Gravity Wells · Starboard Perseus (Gold) & Port Orion (Teal)';
    this.ssrLink.href = 'wells/';
    this.ssrLink.textContent = 'Static Atlas';
    this.copyBtn.style.display = 'none';

    const plugins = listWellPlugins();
    let activeArm = 'All 19';
    this.bodyEl.innerHTML = `
      <input id="coe-pal-q" class="coe-input" placeholder="Search 19 wells (cyber, agents, swarm, preincarnation, music, inventions, otter...)" aria-label="Search Observatory Wells"/>
      <div class="coe-pill-row" id="coe-arm-pills">
        ${ARM_FILTERS.map((a) => `<button type="button" class="coe-pill ${a === activeArm ? 'sel' : ''}" data-arm="${a}">${a}</button>`).join('')}
      </div>
      <div class="coe-radar-wrap" id="coe-radar-wrap">${renderRadarSvg()}</div>
      <div class="coe-well-list" id="coe-pal-list"></div>
    `;
    this._bindRadar(this.bodyEl);

    const listEl = this.bodyEl.querySelector('#coe-pal-list');
    const qEl = this.bodyEl.querySelector('#coe-pal-q');

    const renderList = () => {
      const q = qEl.value.trim().toLowerCase();
      const filtered = plugins.filter((p) => {
        const armOk = activeArm === 'All 19' || p.arm.toLowerCase().includes(activeArm.toLowerCase());
        const qOk = !q || p.slug.includes(q) || p.title.toLowerCase().includes(q) || p.arm.toLowerCase().includes(q) || (p.subtitle || '').toLowerCase().includes(q);
        return armOk && qOk;
      });
      listEl.innerHTML = filtered.map((p) => {
        const isPort = p.arm.includes('Port');
        return `
          <button type="button" class="coe-well-card" data-slug="${p.slug}" data-arm="${p.arm}">
            <div class="coe-mono" style="font-size:11px;color:${isPort ? '#7CF2DF' : '#FAD685'};">/wells/${p.slug} · ${p.arm}</div>
            <div style="font-weight:700;color:#F4EFE6;margin:5px 0 4px;font-size:14px;">${p.title}</div>
            <div style="font-size:12.5px;color:#D4CEC2;line-height:1.45;">${p.subtitle || p.renderStaticSummary()}</div>
          </button>
        `;
      }).join('');
      listEl.querySelectorAll('.coe-well-card').forEach((btn) => {
        btn.addEventListener('click', () => this.openWell(btn.dataset.slug));
      });
    };

    this.bodyEl.querySelectorAll('#coe-arm-pills .coe-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        activeArm = pill.dataset.arm;
        this.bodyEl.querySelectorAll('#coe-arm-pills .coe-pill').forEach((x) => x.classList.toggle('sel', x === pill));
        renderList();
      });
    });

    qEl.addEventListener('input', renderList);
    renderList();
    qEl.focus();
    this.bus.announce('Observatory V2 Command Palette opened. 19 gravity wells available.');
  }

  openWell(slug) {
    const plugin = resolveWellPlugin(slug);
    if (!plugin) return false;
    assertPluginContract(plugin);
    this._unmountActive();

    this.dock.classList.add('open');
    this.trigger.setAttribute('aria-expanded', 'true');
    this.titleEl.textContent = plugin.title;
    this.armEl.textContent = `/wells/${plugin.slug} · ${plugin.arm}`;
    this.ssrLink.href = `wells/${plugin.slug}/`;
    this.ssrLink.textContent = `Open /wells/${plugin.slug}/`;
    this.copyBtn.style.display = 'inline-flex';
    this.bodyEl.innerHTML = '';

    const stage = document.createElement('div');
    this.bodyEl.appendChild(stage);

    this.activePlugin = plugin;
    this._recent = [plugin.slug, ...this._recent.filter((s) => s !== plugin.slug)].slice(0, 5);
    plugin.mountObservatory(stage, this.bus);
    this.bus.emit('coe:well-mounted', { slug: plugin.slug, title: plugin.title });
    this.bus.announce(`Docked into ${plugin.title}`);
    return true;
  }

  _unmountActive() {
    if (this.activePlugin) {
      try { this.activePlugin.unmount(); } catch (err) { console.warn('[Observatory] unmount error:', err); }
      this.bus.emit('coe:well-unmounted', { slug: this.activePlugin.slug });
      this.activePlugin = null;
    }
  }

  close() {
    this._unmountActive();
    this.dock.classList.remove('open');
    this.trigger.setAttribute('aria-expanded', 'false');
    this.bus.announce('Observatory Plugin Dock closed.');
  }
}
