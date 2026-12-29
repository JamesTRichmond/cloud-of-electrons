// /wells/music - WebAudio Karplus-Strong Guitar & Harmonic Lattice Synthesizer
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

export const MODES = {
  Ionian: [0, 2, 4, 5, 7, 9, 11],
  Dorian: [0, 2, 3, 5, 7, 9, 10],
  Phrygian: [0, 1, 3, 5, 7, 8, 10],
  Lydian: [0, 2, 4, 6, 7, 9, 11],
  Mixolydian: [0, 2, 4, 5, 7, 9, 10],
  Aeolian: [0, 2, 3, 5, 7, 8, 10],
  Locrian: [0, 1, 3, 5, 6, 8, 10]
};

const OPEN_STRINGS_HZ = [329.63, 246.94, 196.0, 146.83, 110.0, 82.41]; // E4 B3 G3 D3 A2 E2
const STRING_NAMES = ['e', 'B', 'G', 'D', 'A', 'E'];

function pluckKarplusStrong(audio, freq, bus, lease) {
  if (!audio) return;
  const { ctx, master } = audio;
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * 1.6);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  const period = Math.max(2, Math.round(sampleRate / freq));
  for (let i = 0; i < period; i++) {
    data[i] = (Math.random() * 2 - 1) * 0.65;
  }
  for (let i = period; i < length; i++) {
    data[i] = 0.996 * 0.5 * (data[i - period] + data[i - period + 1]);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(master);
  lease.trackAudio(src);
  src.start();
  bus.setAudioEnergy(0.85);
}

export default {
  id: 'music',
  slug: 'music',
  title: 'Music: Karplus-Strong Guitar & Harmonic Lattice DSP',
  arm: 'Port Orion',
  subtitle: 'Physical-modeling plucked-string WebAudio synth coupled to particle velocity fields',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;
    let activeMode = 'Dorian';

    container.innerHTML = `
      <div class="coe-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <h3>Interactive Karplus-Strong Fretboard &amp; Modal Lattice</h3>
          <div style="display:flex;gap:8px;align-items:center;">
            <select id="mu-mode" class="coe-input" style="width:auto;" aria-label="Musical Mode">
              ${Object.keys(MODES).map((m) => `<option value="${m}" ${m === activeMode ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
            <button class="coe-act" id="mu-strum" type="button">Strum Em9 Chord</button>
          </div>
        </div>
        <div id="mu-fretboard" style="display:grid;grid-template-columns:32px repeat(9,1fr);gap:4px;"></div>
        <canvas id="mu-fft" width="640" height="90" style="width:100%;height:auto;margin-top:14px;background:#05070D;border:1px solid rgba(94,234,212,0.22);"></canvas>
      </div>
    `;

    const fb = container.querySelector('#mu-fretboard');
    const renderFretboard = () => {
      const scale = new Set(MODES[activeMode]);
      let html = '';
      for (let s = 0; s < 6; s++) {
        html += `<div class="coe-mono" style="display:flex;align-items:center;justify-content:center;color:#FAD685;font-size:12px;">${STRING_NAMES[s]}</div>`;
        for (let f = 0; f <= 8; f++) {
          const midiOffset = [4, 11, 7, 2, 9, 4][s] + f;
          const inScale = scale.has(midiOffset % 12);
          const hz = (OPEN_STRINGS_HZ[s] * Math.pow(2, f / 12)).toFixed(2);
          html += `<button type="button" class="coe-fret" data-hz="${hz}" style="padding:7px 2px;font-size:11px;font-family:JetBrains Mono,monospace;cursor:pointer;border:1px solid ${inScale ? 'rgba(94,234,212,0.55)' : 'rgba(237,230,214,0.14)'};background:${inScale ? 'rgba(94,234,212,0.14)' : 'rgba(5,7,13,0.8)'};color:${inScale ? '#7CF2DF' : '#A4AEBC'};border-radius:4px;">${f}</button>`;
        }
      }
      fb.innerHTML = html;
      fb.querySelectorAll('.coe-fret').forEach((btn) => {
        lease.on(btn, 'click', () => {
          pluckKarplusStrong(bus.getAudioContext(), Number(btn.dataset.hz), bus, lease);
        });
      });
    };

    lease.on(container.querySelector('#mu-mode'), 'change', (e) => {
      activeMode = e.target.value;
      renderFretboard();
    });

    lease.on(container.querySelector('#mu-strum'), 'click', () => {
      const chordHz = [82.41, 123.47, 164.81, 196.0, 293.66, 369.99];
      chordHz.forEach((hz, idx) => {
        setTimeout(() => pluckKarplusStrong(bus.getAudioContext(), hz, bus, lease), idx * 55);
      });
    });

    // Live harmonic ribbon driven by COEBus energy
    const fftCv = container.querySelector('#mu-fft');
    const fctx = fftCv.getContext('2d');
    let phase = 0;
    lease.raf(() => {
      phase += 0.08;
      const e = bus.getAudioEnergy();
      bus.setAudioEnergy(e * 0.965);
      fctx.fillStyle = '#05070D';
      fctx.fillRect(0, 0, fftCv.width, fftCv.height);
      const bars = 48;
      for (let i = 0; i < bars; i++) {
        const amp = (0.12 + e * 0.88) * (0.5 + 0.5 * Math.sin(phase + i * 0.45));
        const h = Math.max(4, amp * 74);
        fctx.fillStyle = i % 2 === 0 ? '#FAD685' : '#5EEAD4';
        fctx.fillRect(i * (fftCv.width / bars) + 2, fftCv.height - h, (fftCv.width / bars) - 4, h);
      }
    });

    renderFretboard();
  },

  unmount() {
    if (this._lease) {
      this._lease.releaseAll();
      this._lease = null;
    }
  },

  renderStaticSummary() {
    return 'Zero-dependency Karplus-Strong physical-modeling guitar fretboard synthesizer with modal interchange lattice and live harmonic visualization.';
  }
};
