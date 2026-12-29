// Observatory Plugin Host & Cmd+K Warp Command Palette (WCAG 2.2 AAA Dark Luxury Observatory UI)
import { assertPluginContract } from './well-sdk.js';
import { resolveWellPlugin, listWellPlugins } from '../wells-plugins/registry.js';

const HOST_STYLES = `
#coe-obs-btn{position:fixed;left:22px;bottom:20px;background:rgba(5,7,13,.78);border:1px solid rgba(250,214,133,.36);border-radius:22px;padding:7px 16px;color:#FAD685;font:14px/1.4 'Source Serif 4',Georgia,serif;letter-spacing:.03em;cursor:pointer;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 4px 18px rgba(0,0,0,.55);transition:all .25s ease;z-index:25}
#coe-obs-btn:hover,#coe-obs-btn:focus-visible{border-color:#FAD685;color:#F2ECE1;outline:2px solid #5EEAD4;outline-offset:2px}
#coe-plugin-dock{position:fixed;inset:24px;max-width:960px;max-height:calc(100vh - 48px);margin:auto;display:none;flex-direction:column;background:rgba(8,12,20,.95);border:1px solid rgba(250,214,133,.34);border-radius:14px;color:#F2ECE1;font-family:Inter,-apple-system,sans-serif;box-shadow:0 24px 64px rgba(0,0,0,.85);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);z-index:40;overflow:hidden;user-select:text;-webkit-user-select:text}
#coe-plugin-dock.open{display:flex}
.coe-dock-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 20px;border-bottom:1px solid rgba(242,236,225,.16);background:rgba(14,21,34,.9)}
.coe-dock-title{font-size:17px;font-weight:700;color:#FAD685;margin:0}
.coe-dock-arm{font-family:'JetBrains Mono',monospace;font-size:11.5px;color:#7CF2DF;margin-top:2px}
.coe-dock-body{flex:1;overflow-y:auto;padding:18px 20px}
.coe-dock-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 20px;border-top:1px solid rgba(242,236,225,.14);font-family:'JetBrains Mono',monospace;font-size:12px;color:#A4AEBC;background:rgba(5,7,13,.85)}
.coe-plugin-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px}
.coe-panel{border:1px solid rgba(242,236,225,.16);border-radius:8px;padding:14px 16px;background:rgba(14,21,34,.72)}
.coe-panel h3{margin:0 0 6px;font-size:15px;color:#FAD685}
.coe-sub{margin:0 0 12px;font-size:13px;color:#D4CEC2;line-height:1.5}
.coe-mono{font-family:'JetBrains Mono',monospace}
.coe-kv{display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(242,236,225,.1);font-size:13px}
.coe-act{background:rgba(250,214,133,.12);border:1px solid rgba(250,214,133,.4);color:#FAD685;padding:6px 11px;border-radius:6px;font-size:12.5px;cursor:pointer}
.coe-act:hover,.coe-act:focus-visible{background:rgba(250,214,133,.24);color:#F2ECE1;outline:2px solid #5EEAD4;outline-offset:1px}
.coe-input{background:#05070D;color:#F2ECE1;border:1px solid rgba(242,236,225,.25);border-radius:6px;padding:7px 10px;font-size:13px;width:100%;box-sizing:border-box}
.coe-well-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px;margin-top:12px}
.coe-well-card{text-align:left;background:rgba(14,21,34,.85);border:1px solid rgba(242,236,225,.16);border-radius:8px;padding:12px;cursor:pointer;color:#F2ECE1;transition:border-color .2s}
.coe-well-card:hover,.coe-well-card:focus-visible{border-color:#FAD685;outline:2px solid #5EEAD4}
`;

export class ObservatoryPluginHost {
  constructor(bus, governor) {
    this.bus = bus;
    this.governor = governor;
    this.activePlugin = null;
    this._mounted = false;
  }

  init() {
    if (this._mounted || typeof document === 'undefined') return;
    this._mounted = true;

    const style = document.createElement('style');
    style.id = 'coe-obs-styles';
    style.textContent = HOST_STYLES;
    document.head.appendChild(style);

    const trigger = document.createElement('button');
    trigger.id = 'coe-obs-btn';
    trigger.type = 'button';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.textContent = 'Observatory (19 Wells · Cmd+K)';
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
          <div class="coe-dock-arm" id="coe-dock-arm">19 Live Gravity Wells · Zero-Bloat Micro-Plugins</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <button class="coe-act" id="coe-dock-home" type="button">All 19 Wells</button>
          <a class="coe-act" id="coe-dock-ssr" href="wells/" style="text-decoration:none;">Static SSR Directory</a>
          <button class="coe-act" id="coe-dock-close" type="button" aria-label="Close Observatory Dock">Close (Esc)</button>
        </div>
      </div>
      <div class="coe-dock-body" id="coe-dock-body"></div>
      <div class="coe-dock-foot">
        <span id="coe-dock-perf">Kernel: Active · Tier: ultra</span>
        <span>Shortcuts: Cmd+K / Ctrl+K to open · Esc to eject</span>
      </div>
    `;
    document.body.appendChild(dock);

    this.trigger = trigger;
    this.dock = dock;
    this.titleEl = dock.querySelector('#coe-dock-title');
    this.armEl = dock.querySelector('#coe-dock-arm');
    this.bodyEl = dock.querySelector('#coe-dock-body');
    this.ssrLink = dock.querySelector('#coe-dock-ssr');
    this.perfEl = dock.querySelector('#coe-dock-perf');

    trigger.addEventListener('click', () => this.openPalette());
    dock.querySelector('#coe-dock-home').addEventListener('click', () => this.openPalette());
    dock.querySelector('#coe-dock-close').addEventListener('click', () => this.close());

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
      if (this.perfEl) this.perfEl.textContent = `Kernel: Active · Tier: ${tier} (${fps} FPS)`;
    });
  }

  openPalette() {
    this._unmountActive();
    this.dock.classList.add('open');
    this.trigger.setAttribute('aria-expanded', 'true');
    this.titleEl.textContent = 'Observatory Command Palette';
    this.armEl.textContent = '19 Live Gravity Wells · Starboard Perseus & Port Orion';
    this.ssrLink.href = 'wells/';
    this.ssrLink.textContent = 'Static SSR Directory';

    const plugins = listWellPlugins();
    this.bodyEl.innerHTML = `
      <input id="coe-pal-q" class="coe-input" placeholder="Search 19 wells (cyber, agents, swarm, preincarnation, music, inventions, otter...)" aria-label="Search Observatory Wells"/>
      <div class="coe-well-list" id="coe-pal-list"></div>
    `;
    const listEl = this.bodyEl.querySelector('#coe-pal-list');
    const qEl = this.bodyEl.querySelector('#coe-pal-q');

    const renderList = (query = '') => {
      const q = query.trim().toLowerCase();
      const filtered = plugins.filter((p) =>
        !q || p.slug.includes(q) || p.title.toLowerCase().includes(q) || p.arm.toLowerCase().includes(q) || (p.subtitle || '').toLowerCase().includes(q)
      );
      listEl.innerHTML = filtered.map((p) => `
        <button type="button" class="coe-well-card" data-slug="${p.slug}">
          <div class="coe-mono" style="font-size:11px;color:#7CF2DF;">/wells/${p.slug} · ${p.arm}</div>
          <div style="font-weight:700;color:#FAD685;margin:4px 0;">${p.title}</div>
          <div style="font-size:12.5px;color:#D4CEC2;">${p.subtitle || p.renderStaticSummary()}</div>
        </button>
      `).join('');
      listEl.querySelectorAll('.coe-well-card').forEach((btn) => {
        btn.addEventListener('click', () => this.openWell(btn.dataset.slug));
      });
    };

    qEl.addEventListener('input', () => renderList(qEl.value));
    renderList();
    qEl.focus();
    this.bus.announce('Observatory Command Palette opened. 19 gravity wells available.');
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
    this.bodyEl.innerHTML = '';

    this.activePlugin = plugin;
    plugin.mountObservatory(this.bodyEl, this.bus);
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
