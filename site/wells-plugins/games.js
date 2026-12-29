// /wells/games - Nocturne Volumetric ASCII Shader & UDL Accessibility Arcade
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

const GLYPHS = ' .:-=+*#%@';

export default {
  id: 'games',
  slug: 'games',
  title: 'Playable Thought: Nocturne Volumetric ASCII & UDL Lab',
  arm: 'Port Orion',
  subtitle: 'Beer-Lambert volumetric ASCII lighting engine paired with live WCAG/UDL accessibility filters',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;

    container.innerHTML = `
      <div class="coe-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <h3>Volumetric ASCII Fog Renderer (Move Pointer Over Field)</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <select id="gm-vision" class="coe-input" style="width:auto;" aria-label="UDL Color Vision Mode">
              <option value="none">Standard Palette</option>
              <option value="high">High Contrast AAA</option>
              <option value="protanopia">Protanopia Sim</option>
              <option value="deuteranopia">Deuteranopia Sim</option>
              <option value="tritanopia">Tritanopia Sim</option>
            </select>
            <button class="coe-act" id="gm-cap" type="button">Captions: ON</button>
          </div>
        </div>
        <canvas id="gm-cv" width="640" height="290" style="width:100%;height:auto;background:#05070D;border:1px solid rgba(250,214,133,0.28);"></canvas>
        <div id="gm-caption" class="coe-mono" style="margin-top:8px;font-size:12.5px;color:#FAD685;">[AUDIO CAPTION] Distant foghorn resonates across Beer-Lambert corridor; lantern radius 140px.</div>
      </div>
    `;

    const cv = container.querySelector('#gm-cv');
    const ctx = cv.getContext('2d');
    let lx = 0.5, ly = 0.5, captionsOn = true, mode = 'none', t = 0;

    lease.on(cv, 'pointermove', (e) => {
      const r = cv.getBoundingClientRect();
      lx = (e.clientX - r.left) / r.width;
      ly = (e.clientY - r.top) / r.height;
    });

    lease.on(container.querySelector('#gm-vision'), 'change', (e) => {
      mode = e.target.value;
      const filterMap = {
        none: 'none',
        high: 'contrast(1.45) brightness(1.1)',
        protanopia: 'sepia(0.45) hue-rotate(-22deg) saturate(0.85)',
        deuteranopia: 'sepia(0.35) hue-rotate(15deg) saturate(0.8)',
        tritanopia: 'hue-rotate(110deg) saturate(0.75)'
      };
      cv.style.filter = filterMap[mode] || 'none';
      bus.emit('coe:udl-mode', { mode });
    });

    const capBtn = container.querySelector('#gm-cap');
    const capDiv = container.querySelector('#gm-caption');
    lease.on(capBtn, 'click', () => {
      captionsOn = !captionsOn;
      capBtn.textContent = `Captions: ${captionsOn ? 'ON' : 'OFF'}`;
      capDiv.style.display = captionsOn ? 'block' : 'none';
    });

    const cols = 64, rows = 20;
    lease.raf(() => {
      t += 0.025;
      ctx.fillStyle = '#05070D';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.font = '13px JetBrains Mono, monospace';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const u = c / cols, v = r / rows;
          const dist = Math.hypot((u - lx) * 1.6, v - ly);
          // Beer-Lambert exponential attenuation + moving fog wave
          const fog = 0.65 + 0.35 * Math.sin(u * 9 + t) * Math.cos(v * 7 - t * 0.6);
          const intensity = Math.exp(-dist * 3.1 * fog);
          const idx = Math.min(GLYPHS.length - 1, Math.floor(intensity * GLYPHS.length));
          const ch = GLYPHS[idx];
          if (ch === ' ') continue;
          ctx.fillStyle = intensity > 0.62 ? '#FAD685' : intensity > 0.32 ? '#5EEAD4' : 'rgba(237,230,214,0.45)';
          ctx.fillText(ch, c * 10 + 4, r * 14 + 14);
        }
      }
    });
  },

  unmount() {
    if (this._lease) {
      this._lease.releaseAll();
      this._lease = null;
    }
  },

  renderStaticSummary() {
    return 'Real-time volumetric ASCII Beer-Lambert fog renderer paired with an interactive UDL and WCAG color-vision accessibility showcase.';
  }
};
