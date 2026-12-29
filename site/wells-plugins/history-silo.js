// /wells/history & /wells/fallout - The Agora Chronology & The Silo Vector-CRT Fail-Safe Simulator
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

export function evaluateSiloQuorum({ officerAKey, officerBKey, palChecksumValid, interlockSealed }) {
  if (!interlockSealed) return { state: 'LOCKOUT_TAMPER', authorized: false, message: 'Physical interlock unsealed. Fail-safe lockout engaged.' };
  if (!palChecksumValid) return { state: 'LOCKOUT_PAL', authorized: false, message: 'PAL checksum mismatch. Authorization denied.' };
  if (officerAKey && officerBKey) return { state: 'QUORUM_VERIFIED', authorized: true, message: 'Two-person integrity quorum verified in simulation.' };
  return { state: 'STANDBY_SAFE', authorized: false, message: 'Safe standby: both independent keys required.' };
}

export default {
  id: 'fallout',
  slug: 'fallout',
  aliases: ['history'],
  title: 'The Silo & The Agora: Fail-Safe Quorum & Primary-Source Chronology',
  arm: 'Starboard Perseus',
  subtitle: 'Deterministic two-person-integrity fail-safe state machine + historical primary-source timeline',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;

    const state = { officerAKey: false, officerBKey: false, palChecksumValid: true, interlockSealed: true };

    container.innerHTML = `
      <div class="coe-plugin-grid">
        <div class="coe-panel" style="border-color:rgba(94,234,212,0.35);">
          <h3>The Silo: Vector-CRT Fail-Safe Quorum</h3>
          <p class="coe-sub">Deterministic systems-engineering model of two-person integrity and Permissive Action Link (PAL) interlocks.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0;">
            <button class="coe-act" id="sl-a" type="button">Officer A Key: OFF</button>
            <button class="coe-act" id="sl-b" type="button">Officer B Key: OFF</button>
            <button class="coe-act" id="sl-pal" type="button">PAL Checksum: VALID</button>
            <button class="coe-act" id="sl-int" type="button">Interlock: SEALED</button>
          </div>
          <div id="sl-crt" class="coe-mono" style="padding:14px;background:#030A07;border:1px solid #34D399;color:#6EE7B7;font-size:12.5px;line-height:1.6;"></div>
        </div>
        <div class="coe-panel">
          <h3>The Agora: Primary-Source Chronology</h3>
          <p class="coe-sub">Historical milestones in deterministic verification and public systems craft.</p>
          <ul style="margin:8px 0 0 18px;padding:0;color:#EDE6D6;font-size:13px;line-height:1.65;">
            <li><strong>1787</strong>: Constitutional checks and balances formalize adversarial separation of powers.</li>
            <li><strong>1948</strong>: Shannon publishes A Mathematical Theory of Communication, defining channel reliability.</li>
            <li><strong>1962</strong>: Permissive Action Links (PAL) introduce cryptographic hardware interlocks for fail-safe control.</li>
            <li><strong>2026</strong>: Deterministic agent harnesses pair transition runners with auditable side-effect ledgers.</li>
          </ul>
        </div>
      </div>
    `;

    const crt = container.querySelector('#sl-crt');
    const render = () => {
      const res = evaluateSiloQuorum(state);
      crt.innerHTML = `STATE: <strong>${res.state}</strong><br>AUTHORIZED: ${res.authorized ? 'YES (SIM)' : 'NO'}<br>LOG: ${res.message}`;
      bus.emit('coe:silo-state', res);
    };

    const bind = (id, key, onLabel, offLabel) => {
      const btn = container.querySelector(id);
      lease.on(btn, 'click', () => {
        state[key] = !state[key];
        btn.textContent = state[key] ? onLabel : offLabel;
        render();
      });
    };

    bind('#sl-a', 'officerAKey', 'Officer A Key: ON', 'Officer A Key: OFF');
    bind('#sl-b', 'officerBKey', 'Officer B Key: ON', 'Officer B Key: OFF');
    bind('#sl-pal', 'palChecksumValid', 'PAL Checksum: VALID', 'PAL Checksum: INVALID');
    bind('#sl-int', 'interlockSealed', 'Interlock: SEALED', 'Interlock: BREACHED');
    render();
  },

  unmount() {
    if (this._lease) {
      this._lease.releaseAll();
      this._lease = null;
    }
  },

  renderStaticSummary() {
    return 'Deterministic vector-CRT fail-safe quorum state machine for The Silo paired with The Agora primary-source systems chronology.';
  }
};
