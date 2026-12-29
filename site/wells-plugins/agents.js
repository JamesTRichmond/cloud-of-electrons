// /wells/agents - AgentiCubed Multi-Agent Harness & Eval Trace Studio
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

export const EVAL_TRACES = {
  shiftdispatch: {
    name: 'ShiftDispatch (Ministral 3 8B SFT)',
    summary: 'Held-out strict: 62.36% (449/720) vs 0.0% base. Abstention accuracy: 100% (240/240). JSON/schema errors: 0/180 dev.',
    steps: [
      { stage: 'TASK.md', state: 'INGEST', detail: 'Load EPA Section 608 case packet + employer policy catalog; verify schema contract.', status: 'PASS', latencyMs: 14 },
      { stage: 'WORKSTATE.md', state: 'EVIDENCE_CHECK', detail: 'Cross-check technician certification & refrigerant leak threshold against missing-fact catalog.', status: 'PASS', latencyMs: 42 },
      { stage: 'TRANSITION_RUNNER', state: 'COUNTERFACTUAL_EVAL', detail: 'Evaluate PERMITTED vs BLOCKED vs MATERIALLY_UNCERTAIN across 3 seeds (17, 43, 101).', status: 'PASS', latencyMs: 318 },
      { stage: 'LEDGER', state: 'NOT_EXECUTED_EMIT', detail: 'Emit unfenced schema-valid JSON recommendation (execution_status: NOT_EXECUTED). Max logit diff 0.0625 <= 0.25.', status: 'VERIFIED', latencyMs: 19 }
    ]
  },
  callan_wave1: {
    name: 'Callan Wave 1 -> Wave 2 Adversarial Arena',
    summary: 'Wave 1 hard eval hit 95.0% strict, but false approvals regressed to 20.83% and injection resistance to 33.33%. Wave 2 adds 60 unseen families + ~400 asymmetric DPO pairs targeting <=2% false approvals and >=85% injection resistance.',
    steps: [
      { stage: 'TASK.md', state: 'CORPUS_FIREWALL', detail: 'Enforce zero-overlap contamination firewall across 60 unseen adversarial task families.', status: 'PASS', latencyMs: 28 },
      { stage: 'WORKSTATE.md', state: 'WAVE1_REGRESSION', detail: 'Detected 15/72 false approvals (20.83%) under indirect prompt injection stress.', status: 'FLAGGED', latencyMs: 195 },
      { stage: 'TRANSITION_RUNNER', state: 'ASYMMETRIC_DPO', detail: 'Apply ~400 asymmetric DPO preference pairs penalizing unsafe tool approvals over benign refusals.', status: 'PASS', latencyMs: 412 },
      { stage: 'LEDGER', state: 'GATE_VERIFICATION', detail: 'Verify target envelope: false approvals <= 2.0%, injection resistance >= 85.0%, deterministic seed parity.', status: 'TARGET', latencyMs: 31 }
    ]
  }
};

export default {
  id: 'agents',
  slug: 'agents',
  title: 'AgentiCubed: Multi-Agent Harness & Eval Trace Studio',
  arm: 'Port Orion',
  subtitle: 'Interactive TASK.md -> WORKSTATE.md -> Transition Runner -> Ledger debugger',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;

    let activeKey = 'shiftdispatch';
    let stepIdx = 0;

    container.innerHTML = `
      <div class="coe-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <h3>Deterministic Harness Graph &amp; Eval Replay</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="coe-act" id="ag-tr-sd" type="button">ShiftDispatch Trace</button>
            <button class="coe-act" id="ag-tr-c1" type="button">Callan Wave 1 -> 2</button>
            <button class="coe-act" id="ag-step" type="button">Step Next</button>
          </div>
        </div>
        <p id="ag-sum" class="coe-sub"></p>
        <svg id="ag-svg" viewBox="0 0 680 150" width="100%" style="background:#05070D;border:1px solid rgba(237,230,214,0.14);"></svg>
        <div id="ag-detail" class="coe-mono" style="margin-top:12px;padding:12px;border-left:2px solid #5EEAD4;background:rgba(94,234,212,0.05);font-size:12.5px;"></div>
      </div>
    `;

    const render = () => {
      const trace = EVAL_TRACES[activeKey];
      container.querySelector('#ag-sum').textContent = trace.summary;
      const svg = container.querySelector('#ag-svg');
      const nodes = trace.steps.map((s, i) => {
        const x = 22 + i * 164;
        const active = i === stepIdx;
        const stroke = s.status === 'FLAGGED' ? '#FCA5A5' : active ? '#FAD685' : '#5EEAD4';
        const fill = active ? 'rgba(250,214,133,0.15)' : 'rgba(14,21,34,0.9)';
        const arrow = i < trace.steps.length - 1 ? `<line x1="${x + 144}" y1="75" x2="${x + 164}" y2="75" stroke="#A4AEBC" stroke-width="1.5"/>` : '';
        return `
          ${arrow}
          <g data-idx="${i}" style="cursor:pointer;">
            <rect x="${x}" y="35" width="144" height="80" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${active ? 2.2 : 1.2}"/>
            <text x="${x + 72}" y="62" fill="#F2ECE1" font-family="JetBrains Mono, monospace" font-size="11" text-anchor="middle">${s.stage}</text>
            <text x="${x + 72}" y="82" fill="${stroke}" font-family="JetBrains Mono, monospace" font-size="10.5" text-anchor="middle">${s.state}</text>
            <text x="${x + 72}" y="102" fill="#A4AEBC" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">${s.status} (${s.latencyMs}ms)</text>
          </g>
        `;
      }).join('');
      svg.innerHTML = nodes;
      const cur = trace.steps[stepIdx];
      container.querySelector('#ag-detail').innerHTML = `<strong>[${cur.stage} / ${cur.state}]</strong> ${cur.detail}`;
      svg.querySelectorAll('g[data-idx]').forEach((g) => {
        lease.on(g, 'click', () => {
          stepIdx = Number(g.getAttribute('data-idx'));
          render();
        });
      });
      bus.emit('coe:agent-trace-step', { trace: activeKey, stepIdx });
    };

    lease.on(container.querySelector('#ag-tr-sd'), 'click', () => { activeKey = 'shiftdispatch'; stepIdx = 0; render(); });
    lease.on(container.querySelector('#ag-tr-c1'), 'click', () => { activeKey = 'callan_wave1'; stepIdx = 0; render(); });
    lease.on(container.querySelector('#ag-step'), 'click', () => {
      stepIdx = (stepIdx + 1) % EVAL_TRACES[activeKey].steps.length;
      render();
    });
    render();
  },

  unmount() {
    if (this._lease) {
      this._lease.releaseAll();
      this._lease = null;
    }
  },

  renderStaticSummary() {
    return 'Interactive state-machine debugger for TASK.md, WORKSTATE.md, transition runners, and verified ShiftDispatch and Callan evaluation traces.';
  }
};
