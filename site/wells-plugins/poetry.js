// /wells/poetry & /wells/meditation V2 - Particle-Typography Composer, Solfeggio Chord & Breathwork Lotus
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

const POEM_PRESETS = [
  'Out of the drift, a single line holds.',
  'Between two silences, the stars agree.',
  'We are the weather asking what it means.',
  'Hold light softly until it learns to stay.'
];

export default {
  id: 'poetry',
  slug: 'poetry',
  title: 'Poetry & Meditation: Particle-Typography & Breathwork Field',
  arm: 'Central / Starboard',
  subtitle: 'Condense custom lines into drifting starlight, sound Solfeggio chords, and export PNG postcards',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;

    container.innerHTML = `
      <div class="coe-panel">
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <input id="po-line" class="coe-input" style="flex:1;min-width:220px;" value="${POEM_PRESETS[0]}" aria-label="Poetry line to condense"/>
          <select id="po-breath" class="coe-input" style="width:auto;" aria-label="Breathwork cadence">
            <option value="box">Box Breath (4-4-4-4)</option>
            <option value="coherent">Coherent (5.5s / 5.5s)</option>
            <option value="relax">4-7-8 Cadence</option>
          </select>
          <button class="coe-act coe-act-teal" id="po-bowl" type="button">Solfeggio Chord</button>
          <button class="coe-act" id="po-export" type="button">Export PNG</button>
        </div>
        <div class="coe-pill-row" style="margin-top:0;">
          ${POEM_PRESETS.map((line, i) => `<button type="button" class="coe-pill po-pre" data-line="${line}">Line ${i + 1}</button>`).join('')}
        </div>
        <canvas id="po-cv" width="680" height="290" style="width:100%;height:auto;background:#05070D;border:1px solid rgba(250,214,133,0.34);border-radius:8px;"></canvas>
        <div id="po-status" class="coe-mono" style="margin-top:8px;font-size:12px;color:#7CF2DF;">Breath cadence: Inhale</div>
      </div>
    `;

    const cv = container.querySelector('#po-cv');
    const ctx = cv.getContext('2d');
    const input = container.querySelector('#po-line');
    const breathSel = container.querySelector('#po-breath');
    const status = container.querySelector('#po-status');

    const off = document.createElement('canvas');
    off.width = cv.width; off.height = cv.height;
    const octx = off.getContext('2d');

    const COUNT = 1100;
    const particles = Array.from({ length: COUNT }, () => ({
      x: Math.random() * cv.width,
      y: Math.random() * cv.height,
      tx: cv.width / 2,
      ty: cv.height / 2,
      vx: 0, vy: 0,
      gold: Math.random() > 0.25
    }));

    const sampleText = (text) => {
      octx.clearRect(0, 0, off.width, off.height);
      octx.fillStyle = '#fff';
      octx.font = 'italic 32px Georgia, serif';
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
    container.querySelectorAll('.po-pre').forEach((btn) => {
      lease.on(btn, 'click', () => { input.value = btn.dataset.line; sampleText(input.value); });
    });

    lease.on(container.querySelector('#po-bowl'), 'click', () => {
      const audio = bus.getAudioContext();
      if (!audio) return;
      const { ctx: actx, master } = audio;
      [432, 528, 963].forEach((freq, idx) => {
        const osc = actx.createOscillator();
        const g = actx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const amp = idx === 0 ? 0.2 : idx === 1 ? 0.14 : 0.08;
        g.gain.setValueAtTime(amp, actx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 4.8);
        osc.connect(g); g.connect(master);
        lease.trackAudio(osc); lease.trackAudio(g);
        osc.start(); osc.stop(actx.currentTime + 5.0);
      });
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

      ctx.fillStyle = 'rgba(5,7,13,0.24)';
      ctx.fillRect(0, 0, cv.width, cv.height);

      // Concentric breathing lotus rings
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.arc(cv.width / 2, cv.height / 2, 28 + ringScale * (58 + r * 26), 0, Math.PI * 2);
        ctx.strokeStyle = r === 0 ? 'rgba(94,234,212,0.34)' : 'rgba(250,214,133,0.12)';
        ctx.lineWidth = r === 0 ? 1.8 : 1;
        ctx.stroke();
      }

      for (const p of particles) {
        p.vx = (p.vx + (p.tx - p.x) * 0.048) * 0.78;
        p.vy = (p.vy + (p.ty - p.y) * 0.048) * 0.78;
        p.x += p.vx;
        p.y += p.vy;
        ctx.fillStyle = p.gold ? '#FAD685' : '#7CF2DF';
        ctx.fillRect(p.x, p.y, 1.9, 1.9);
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
    return 'Interactive particle-typography composer with curated line presets, Solfeggio harmonic chord synthesis, concentric breathwork lotus pacing, and PNG postcard export.';
  }
};
