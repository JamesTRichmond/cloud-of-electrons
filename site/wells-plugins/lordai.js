// /wells/lordai (alias /wells/perception) - Retinal & Neural Receptive-Field Gabor Simulator
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

export function gaborValue(x, y, theta, freq, sigma, phase) {
  const xr = x * Math.cos(theta) + y * Math.sin(theta);
  const yr = -x * Math.sin(theta) + y * Math.cos(theta);
  const env = Math.exp(-(xr * xr + yr * yr) / (2 * sigma * sigma));
  return env * Math.cos(2 * Math.PI * freq * xr + phase);
}

export default {
  id: 'lordai',
  slug: 'lordai',
  aliases: ['perception'],
  title: 'Biological Perception: Retinal & Gabor Receptive-Field Lab',
  arm: 'Port Orion',
  subtitle: 'Real-time 2D V1 Gabor receptive-field kernel & lateral inhibition simulator (resolves lordai/perception)',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;

    container.innerHTML = `
      <div class="coe-panel">
        <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start;">
          <canvas id="gb-cv" width="220" height="220" style="background:#05070D;border:1px solid rgba(94,234,212,0.35);"></canvas>
          <div style="flex:1;min-width:200px;">
            <h3>V1 Simple-Cell Gabor Kernel</h3>
            <p class="coe-sub">Tune orientation, spatial frequency, and Gaussian envelope to inspect excitatory (gold) and inhibitory (teal) receptive-field lobes.</p>
            <label class="coe-mono" style="display:block;font-size:12px;margin-bottom:8px;">Orientation (&theta;): <input id="gb-th" type="range" min="0" max="180" value="45"/></label>
            <label class="coe-mono" style="display:block;font-size:12px;margin-bottom:8px;">Frequency: <input id="gb-fr" type="range" min="2" max="14" value="6"/></label>
            <label class="coe-mono" style="display:block;font-size:12px;margin-bottom:8px;">Envelope (&sigma;): <input id="gb-sg" type="range" min="15" max="70" value="38"/></label>
            <div id="gb-readout" class="coe-mono" style="font-size:12px;color:#FAD685;margin-top:8px;"></div>
          </div>
        </div>
      </div>
    `;

    const cv = container.querySelector('#gb-cv');
    const ctx = cv.getContext('2d');
    const thIn = container.querySelector('#gb-th');
    const frIn = container.querySelector('#gb-fr');
    const sgIn = container.querySelector('#gb-sg');
    const readout = container.querySelector('#gb-readout');

    const draw = () => {
      const theta = (Number(thIn.value) * Math.PI) / 180;
      const freq = Number(frIn.value) / 100;
      const sigma = Number(sgIn.value);
      const img = ctx.createImageData(cv.width, cv.height);
      const cx = cv.width / 2, cy = cv.height / 2;
      for (let y = 0; y < cv.height; y++) {
        for (let x = 0; x < cv.width; x++) {
          const v = gaborValue(x - cx, y - cy, theta, freq, sigma, 0);
          const idx = (y * cv.width + x) * 4;
          if (v >= 0) {
            img.data[idx] = Math.min(255, Math.round(v * 250));
            img.data[idx + 1] = Math.min(255, Math.round(v * 214));
            img.data[idx + 2] = Math.min(255, Math.round(v * 133));
          } else {
            const av = -v;
            img.data[idx] = Math.min(255, Math.round(av * 94));
            img.data[idx + 1] = Math.min(255, Math.round(av * 234));
            img.data[idx + 2] = Math.min(255, Math.round(av * 212));
          }
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      readout.textContent = `theta=${thIn.value} deg | freq=${freq.toFixed(2)} cyc/px | sigma=${sigma}px`;
      bus.emit('coe:gabor-update', { theta: Number(thIn.value), freq, sigma });
    };

    [thIn, frIn, sgIn].forEach((el) => lease.on(el, 'input', draw));
    draw();
  },

  unmount() {
    if (this._lease) {
      this._lease.releaseAll();
      this._lease = null;
    }
  },

  renderStaticSummary() {
    return 'Real-time 2D V1 Gabor receptive-field and lateral inhibition simulator resolving the lordai and perception well mapping.';
  }
};
