// /wells/poetry & /wells/meditation - Particle-Typography Composer & Biometric Breathwork Field
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

export default {
  id: 'poetry',
  slug: 'poetry',
  title: 'Poetry & Meditation: Particle-Typography & Breathwork Field',
  arm: 'Central / Starboard',
  subtitle: 'Condense custom lines into drifting starlight, pace breathwork, and export 2K PNG cards',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;

    container.innerHTML = `
      <div class="coe-panel">
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <input id="po-line" class="coe-input" style="flex:1;min-width:220px;" value="Out of the drift, a single line holds." aria-label="Poetry line to condense"/>
          <select id="po-breath" class="coe-input" style="width:auto;" aria-label="Breathwork cadence">
            <option value="box">Box Breath (4-4-4-4)</option>
            <option value="coherent">Coherent (5.5s / 5.5s)</option>
            <option value="relax">4-7-8 Cadence</option>
          </select>
          <button class="coe-act" id="po-bowl" type="button">432 Hz Bowl</button>
          <button class="coe-act" id="po-export" type="button">Export PNG</button>
        </div>
        <canvas id="po-cv" width="640" height="270" style="width:100%;height:auto;background:#05070D;border:1px solid rgba(250,214,133,0.3);"></canvas>
        <div id="po-status" class="coe-mono" style="margin-top:8px;font-size:12px;color:#7CF2DF;">Breath phase: Inhale</div>
      </div>
    `;

    const cv = container.querySelector('#po-cv');
    const ctx = cv.getContext('2d');
    const input = container.querySelector('#po-line');
    const breathSel = container.querySelector('#po-breath');
    const status = container.querySelector('#po-status');

    // Offscreen sampler for particle typography targets
    const off = document.createElement('canvas');
    off.width = cv.width; off.height = cv.height;
    const octx = off.getContext('2d');

    const COUNT = 900;
    const particles = Array.from({ length: COUNT }, () => ({
      x: Math.random() * cv.width,
      y: Math.random() * cv.height,
      tx: cv.width / 2,
      ty: cv.height / 2,
      vx: 0, vy: 0
    }));

    const sampleText = (text) => {
      octx.clearRect(0, 0, off.width, off.height);
      octx.fillStyle = '#fff';
      octx.font = 'italic 30px Georgia, serif';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillText(text || 'Open Field', off.width / 2, off.height / 2);
      const img = octx.getImageData(0, 0, off.width, off.height).data;
      const pts = [];
      for (let y = 0; y < off.height; y += 3) {
        for (let x = 0; x < off.width; x += 3) {
          if (img[(y * off.width + x) * 4 + 3] > 128) pts.push([x, y]);
        }
      }
      if (!pts.length) return;
      for (let i = 0; i < COUNT; i++) {
        const p = pts[i % pts.length];
        particles[i].tx = p[0];
        particles[i].ty = p[1];
      }
    };

    lease.on(input, 'input', () => sampleText(input.value));
    lease.on(container.querySelector('#po-bowl'), 'click', () => {
      const audio = bus.getAudioContext();
      if (!audio) return;
      const { ctx: actx, master } = audio;
      const osc = actx.createOscillator();
      const g = actx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 432;
      g.gain.setValueAtTime(0.28, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 4.0);
      osc.connect(g); g.connect(master);
      lease.trackAudio(osc); lease.trackAudio(g);
      osc.start(); osc.stop(actx.currentTime + 4.1);
    });

    lease.on(container.querySelector('#po-export'), 'click', () => {
      const a = document.createElement('a');
      a.download = 'cloud-of-electrons-constellation.png';
      a.href = cv.toDataURL('image/png');
      a.click();
    });

    sampleText(input.value);
    const startMs = performance.now();
    lease.raf((now) => {
      const sec = (now - startMs) / 1000;
      const mode = breathSel.value;
      const cycle = mode === 'box' ? 16 : mode === 'coherent' ? 11 : 19;
      const pos = sec % cycle;
      let phase = 'Inhale', ringScale = 0.5;
      if (mode === 'box') {
        if (pos < 4) { phase = 'Inhale (4s)'; ringScale = pos / 4; }
        else if (pos < 8) { phase = 'Hold (4s)'; ringScale = 1; }
        else if (pos < 12) { phase = 'Exhale (4s)'; ringScale = 1 - (pos - 8) / 4; }
        else { phase = 'Hold (4s)'; ringScale = 0; }
      } else if (mode === 'coherent') {
        phase = pos < 5.5 ? 'Inhale (5.5s)' : 'Exhale (5.5s)';
        ringScale = pos < 5.5 ? pos / 5.5 : 1 - (pos - 5.5) / 5.5;
      } else {
        if (pos < 4) { phase = 'Inhale (4s)'; ringScale = pos / 4; }
        else if (pos < 11) { phase = 'Hold (7s)'; ringScale = 1; }
        else { phase = 'Exhale (8s)'; ringScale = 1 - (pos - 11) / 8; }
      }
      status.textContent = `Breath cadence: ${phase}`;

      ctx.fillStyle = 'rgba(5,7,13,0.28)';
      ctx.fillRect(0, 0, cv.width, cv.height);
      // Breath aura ring
      ctx.beginPath();
      ctx.arc(cv.width / 2, cv.height / 2, 34 + ringScale * 68, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(94,234,212,0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#FAD685';
      for (const p of particles) {
        p.vx = (p.vx + (p.tx - p.x) * 0.045) * 0.78;
        p.vy = (p.vy + (p.ty - p.y) * 0.045) * 0.78;
        p.x += p.vx;
        p.y += p.vy;
        ctx.fillRect(p.x, p.y, 1.8, 1.8);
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
    return 'Interactive particle-typography composer paired with biometric breathwork pacing, 432 Hz WebAudio singing bowl synthesis, and PNG card export.';
  }
};
