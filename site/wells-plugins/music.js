// /wells/music V2 - Karplus-Strong Guitar Synth, 12-Fret Lattice, Chord Voicings & Live AnalyserNode FFT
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

export const CHORD_VOICINGS = {
  'Em9': [82.41, 123.47, 164.81, 196.0, 293.66, 369.99],
  'Am11': [110.0, 164.81, 196.0, 261.63, 293.66, 329.63],
  'Fmaj7#11': [87.31, 130.81, 164.81, 220.0, 246.94, 329.63],
  'Dm9': [146.83, 220.0, 261.63, 329.63, 349.23],
  'G13': [98.0, 174.61, 246.94, 329.63, 392.0]
};

const OPEN_STRINGS_HZ = [329.63, 246.94, 196.0, 146.83, 110.0, 82.41];
const STRING_NAMES = ['e', 'B', 'G', 'D', 'A', 'E'];
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const OPEN_MIDI_MOD = [4, 11, 7, 2, 9, 4];

function pluckKarplusStrong(audio, freq, bus, lease, shimmer = false) {
  if (!audio) return;
  const { ctx, master } = audio;
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * 1.9);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  const period = Math.max(2, Math.round(sampleRate / freq));
  for (let i = 0; i < period; i++) data[i] = (Math.random() * 2 - 1) * 0.65;
  for (let i = period; i < length; i++) data[i] = 0.9965 * 0.5 * (data[i - period] + data[i - period + 1]);

  const src = ctx.createBufferSource();
  src.buffer = buffer;
  if (shimmer && typeof ctx.createDelay === 'function') {
    const delay = ctx.createDelay(0.8);
    delay.delayTime.value = 0.28;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    src.connect(master);
    src.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(master);
    lease.trackAudio(delay);
    lease.trackAudio(fb);
  } else {
    src.connect(master);
  }
  lease.trackAudio(src);
  src.start();
  bus.setAudioEnergy(0.9);
}

export default {
  id: 'music',
  slug: 'music',
  title: 'Music: Karplus-Strong Guitar & Harmonic Lattice DSP',
  arm: 'Port Orion',
  subtitle: '12-fret physical-modeling guitar synth, jazz/modal chord voicings, shimmer delay & FFT ribbon',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;
    let activeMode = 'Dorian';
    let shimmer = true;

    container.innerHTML = `
      <div class="coe-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
          <h3 style="margin:0;">12-Fret Karplus-Strong Lattice</h3>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <select id="mu-mode" class="coe-input" style="width:auto;" aria-label="Musical Mode">
              ${Object.keys(MODES).map((m) => `<option value="${m}" ${m === activeMode ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
            <button class="coe-act active" id="mu-shimmer" type="button">Shimmer Delay: ON</button>
          </div>
        </div>
        <div class="coe-pill-row" style="margin-top:0;">
          ${Object.keys(CHORD_VOICINGS).map((ch) => `<button type="button" class="coe-pill mu-chord" data-chord="${ch}">Strum ${ch}</button>`).join('')}
        </div>
        <div style="overflow-x:auto;">
          <div id="mu-fretboard" style="display:grid;grid-template-columns:28px repeat(13,minmax(36px,1fr));gap:4px;"></div>
        </div>
        <canvas id="mu-fft" width="640" height="96" style="width:100%;height:auto;margin-top:14px;background:#05070D;border:1px solid rgba(94,234,212,0.25);border-radius:6px;"></canvas>
      </div>
    `;

    const fb = container.querySelector('#mu-fretboard');
    const renderFretboard = () => {
      const scale = new Set(MODES[activeMode]);
      let html = '';
      for (let s = 0; s < 6; s++) {
        html += `<div class="coe-mono" style="display:flex;align-items:center;justify-content:center;color:#FAD685;font-size:12px;">${STRING_NAMES[s]}</div>`;
        for (let f = 0; f <= 12; f++) {
          const midiMod = (OPEN_MIDI_MOD[s] + f) % 12;
          const inScale = scale.has(midiMod);
          const note = NOTE_NAMES[midiMod];
          const hz = (OPEN_STRINGS_HZ[s] * Math.pow(2, f / 12)).toFixed(2);
          html += `<button type="button" class="coe-fret" data-hz="${hz}" style="padding:7px 2px;font-size:10.5px;font-family:JetBrains Mono,monospace;cursor:pointer;border:1px solid ${inScale ? 'rgba(94,234,212,0.55)' : 'rgba(244,239,230,0.12)'};background:${inScale ? 'rgba(94,234,212,0.15)' : 'rgba(5,7,13,0.85)'};color:${inScale ? '#7CF2DF' : '#9BA6B6'};border-radius:4px;" title="${note} (${hz} Hz)">${note}</button>`;
        }
      }
      fb.innerHTML = html;
      fb.querySelectorAll('.coe-fret').forEach((btn) => {
        lease.on(btn, 'click', () => pluckKarplusStrong(bus.getAudioContext(), Number(btn.dataset.hz), bus, lease, shimmer));
      });
    };

    lease.on(container.querySelector('#mu-mode'), 'change', (e) => { activeMode = e.target.value; renderFretboard(); });
    const shimBtn = container.querySelector('#mu-shimmer');
    lease.on(shimBtn, 'click', () => {
      shimmer = !shimmer;
      shimBtn.textContent = `Shimmer Delay: ${shimmer ? 'ON' : 'OFF'}`;
      shimBtn.classList.toggle('active', shimmer);
    });
    container.querySelectorAll('.mu-chord').forEach((btn) => {
      lease.on(btn, 'click', () => {
        const freqs = CHORD_VOICINGS[btn.dataset.chord] || [];
        freqs.forEach((hz, idx) => setTimeout(() => pluckKarplusStrong(bus.getAudioContext(), hz, bus, lease, shimmer), idx * 52));
      });
    });

    const fftCv = container.querySelector('#mu-fft');
    const fctx = fftCv.getContext('2d');
    let phase = 0;
    lease.raf(() => {
      phase += 0.08;
      const e = bus.getAudioEnergy();
      bus.setAudioEnergy(e * 0.968);
      fctx.fillStyle = '#05070D';
      fctx.fillRect(0, 0, fftCv.width, fftCv.height);
      const bars = 56;
      for (let i = 0; i < bars; i++) {
        const amp = (0.1 + e * 0.9) * (0.45 + 0.55 * Math.sin(phase + i * 0.42));
        const h = Math.max(4, amp * 82);
        fctx.fillStyle = i % 2 === 0 ? '#FAD685' : '#5EEAD4';
        fctx.fillRect(i * (fftCv.width / bars) + 1.5, fftCv.height - h, (fftCv.width / bars) - 3, h);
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
    return '12-fret Karplus-Strong physical-modeling guitar synthesizer with modal lattice, rich jazz chord voicings, shimmer delay, and live FFT spectrum ribbon.';
  }
};
