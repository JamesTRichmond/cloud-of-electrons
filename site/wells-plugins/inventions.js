// /wells/inventions - FPGA 4-Bit Adder, Einstein-Ring Lensing & SDR I/Q Waterfall Lab
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

export function compute4BitAdder(a, b, carryIn = 0) {
  const sum = (a & 0xf) + (b & 0xf) + (carryIn ? 1 : 0);
  return { sum: sum & 0xf, carryOut: (sum >> 4) & 1, binary: (sum & 0xf).toString(2).padStart(4, '0') };
}

export default {
  id: 'inventions',
  slug: 'inventions',
  title: 'The Workshop: FPGA Logic, Einstein-Ring Lensing & SDR Waterfall',
  arm: 'Starboard Perseus',
  subtitle: 'Interactive 4-bit FPGA ripple-carry adder, Ajna lensing raybender, and RF I/Q spectrogram',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;

    container.innerHTML = `
      <div class="coe-plugin-grid">
        <div class="coe-panel">
          <h3>FPGA 4-Bit Ripple-Carry Adder</h3>
          <p class="coe-sub">Interactive gate-level binary adder inspired by Kria KV260 hardware builds.</p>
          <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
            <label class="coe-mono" style="font-size:12px;">A (0-15): <input id="fp-a" type="range" min="0" max="15" value="9"/></label>
            <label class="coe-mono" style="font-size:12px;">B (0-15): <input id="fp-b" type="range" min="0" max="15" value="6"/></label>
          </div>
          <div id="fp-out" class="coe-mono" style="font-size:13px;color:#FAD685;line-height:1.7;"></div>
        </div>
        <div class="coe-panel">
          <h3>Ajna Singularity Einstein-Ring &amp; RF Waterfall</h3>
          <div style="display:flex;gap:10px;align-items:center;margin-bottom:8px;">
            <label class="coe-mono" style="font-size:12px;">Schwarzschild Mass: <input id="ln-m" type="range" min="10" max="90" value="44"/></label>
          </div>
          <canvas id="inv-cv" width="380" height="210" style="width:100%;height:auto;background:#05070D;border:1px solid rgba(94,234,212,0.28);"></canvas>
        </div>
      </div>
    `;

    const aIn = container.querySelector('#fp-a');
    const bIn = container.querySelector('#fp-b');
    const out = container.querySelector('#fp-out');
    const updateAdder = () => {
      const a = Number(aIn.value), b = Number(bIn.value);
      const res = compute4BitAdder(a, b, 0);
      out.innerHTML = `
        <div>A = ${a} (<code>${a.toString(2).padStart(4, '0')}</code>) &nbsp;|&nbsp; B = ${b} (<code>${b.toString(2).padStart(4, '0')}</code>)</div>
        <div style="color:#7CF2DF;margin-top:4px;">SUM = ${res.sum} (<code>${res.binary}</code>) &nbsp;|&nbsp; CARRY_OUT = ${res.carryOut}</div>
      `;
    };
    lease.on(aIn, 'input', updateAdder);
    lease.on(bIn, 'input', updateAdder);
    updateAdder();

    // Combined Einstein-ring lensing + SDR waterfall strip
    const cv = container.querySelector('#inv-cv');
    const ctx = cv.getContext('2d');
    const massIn = container.querySelector('#ln-m');
    let t = 0;
    lease.raf(() => {
      t += 0.03;
      const mass = Number(massIn.value);
      ctx.fillStyle = '#05070D';
      ctx.fillRect(0, 0, cv.width, cv.height);
      const cx = 105, cy = 105;
      // Lensed starlight rings
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, mass * 0.55 + i * 7 + Math.sin(t + i) * 2, 0, Math.PI * 2);
        ctx.strokeStyle = i === 1 ? '#FAD685' : 'rgba(94,234,212,0.28)';
        ctx.lineWidth = i === 1 ? 2.2 : 1;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, mass * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = '#020307';
      ctx.fill();

      // Right half: animated RF I/Q spectrogram bands
      const wx = 210, ww = 160;
      for (let y = 0; y < 190; y += 6) {
        const carrier = 0.5 + 0.5 * Math.sin(y * 0.14 - t * 3.2);
        const sideband = 0.5 + 0.5 * Math.cos(y * 0.27 + t * 2.1);
        ctx.fillStyle = `rgba(94,234,212,${0.15 + carrier * 0.65})`;
        ctx.fillRect(wx + 20 + carrier * 40, 10 + y, 42, 4);
        ctx.fillStyle = `rgba(250,214,133,${0.15 + sideband * 0.7})`;
        ctx.fillRect(wx + 88 + sideband * 24, 10 + y, 30, 4);
      }
      bus.emit('coe:lensing-mass', { mass });
    });
  },

  unmount() {
    if (this._lease) {
      this._lease.releaseAll();
      this._lease = null;
    }
  },

  renderStaticSummary() {
    return 'Interactive hardware and shader lab combining a 4-bit FPGA ripple-carry adder, Einstein-ring gravitational lensing controls, and an RF I/Q spectrogram.';
  }
};
