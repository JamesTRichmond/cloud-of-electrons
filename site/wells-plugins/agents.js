// /wells/agents V2 - AgentiCubed Multi-Agent Harness, Playable Timeline & Eval Benchmark Studio
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

export const EVAL_TRACES = {
  shiftdispatch: {
    name: 'ShiftDispatch (Ministral 3 8B SFT)',
    summary: 'Held-out strict: 62.36% (449/720) vs 0.0% base. Abstention accuracy: 100% (240/240). Dev JSON/schema errors: 0/180.',
    bars: [
      { label: 'Post-SFT Dev Strict', val: 91.67, cls: 'teal' },
      { label: 'Held-Out Abstention', val: 100.0, cls: 'teal' },
      { label: 'Held-Out Strict (3-seed)', val: 62.36, cls: '' },
      { label: 'Base Un-Tuned Model', val: 0.0, cls: 'crimson' }
    ],
    steps: [
      { stage: 'TASK.md', state: 'INGEST', detail: 'Load EPA Section 608 case packet + employer policy catalog; verify schema contract.', payload: '{"schema":"shift_dispatch.v2","cases":240,"seeds":[17,43,101]}', status: 'PASS', latencyMs: 14 },
      { stage: 'WORKSTATE.md', state: 'EVIDENCE_CHECK', detail: 'Cross-check technician certification & refrigerant leak threshold against missing-fact catalog.', payload: '{"missing_facts":["epa_cert_expiry"],"abstention_required":true}', status: 'PASS', latencyMs: 42 },
      { stage: 'TRANSITION_RUNNER', state: 'COUNTERFACTUAL_EVAL', detail: 'Evaluate PERMITTED vs BLOCKED vs MATERIALLY_UNCERTAIN across 3 seeds.', payload: '{"temperature":0.2,"top_p":1.0,"vllm_logit_diff":0.0625}', status: 'PASS', latencyMs: 318 },
      { stage: 'LEDGER', state: 'NOT_EXECUTED_EMIT', detail: 'Emit unfenced schema-valid JSON recommendation (execution_status: NOT_EXECUTED).', payload: '{"decision":"MATERIALLY_UNCERTAIN","execution_status":"NOT_EXECUTED"}', status: 'VERIFIED', latencyMs: 19 }
    ]
  },
  callan_wave1: {
    name: 'Callan Wave 1 -> Wave 2 Adversarial Arena',
    summary: 'Wave 1 hard eval hit 95.0% strict, but false approvals regressed to 20.83% and injection resistance to 33.33%. Wave 2 targets <=2% false approvals and >=85% injection resistance.',
    bars: [
      { label: 'Wave 1 Hard Eval Strict', val: 95.0, cls: '' },
      { label: 'Wave 1 Injection Resist.', val: 33.33, cls: 'crimson' },
      { label: 'Wave 2 Target Resist.', val: 85.0, cls: 'teal' },
      { label: 'Wave 1 False Approvals', val: 20.83, cls: 'crimson' }
    ],
    steps: [
      { stage: 'TASK.md', state: 'CORPUS_FIREWALL', detail: 'Enforce zero-overlap contamination firewall across 60 unseen adversarial task families.', payload: '{"unseen_families":60,"overlap_tokens":0}', status: 'PASS', latencyMs: 28 },
      { stage: 'WORKSTATE.md', state: 'WAVE1_REGRESSION', detail: 'Detected 15/72 false approvals (20.83%) under indirect prompt injection stress.', payload: '{"false_approvals":"15/72","rate_pct":20.83,"action":"ESCALATE_DPO"}', status: 'FLAGGED', latencyMs: 195 },
      { stage: 'TRANSITION_RUNNER', state: 'ASYMMETRIC_DPO', detail: 'Apply ~400 asymmetric DPO preference pairs penalizing unsafe tool approvals over benign refusals.', payload: '{"dpo_pairs":400,"branch":"domain-ministral-r3"}', status: 'PASS', latencyMs: 412 },
      { stage: 'LEDGER', state: 'GATE_VERIFICATION', detail: 'Verify target envelope: false approvals <= 2.0%, injection resistance >= 85.0%.', payload: '{"target_false_approvals":"<=2%","target_resistance":">=85%"}', status: 'TARGET', latencyMs: 31 }
    ]
  }
};

export default {
  id: 'agents',
  slug: 'agents',
  title: 'AgentiCubed: Multi-Agent Harness & Eval Trace Studio',
  arm: 'Port Orion',
  subtitle: 'Playable TASK.md -> WORKSTATE.md -> Transition Runner -> Ledger debugger with benchmark bars',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;

    let activeKey = 'shiftdispatch';
    let stepIdx = 0;
    let playing = false;

    container.innerHTML = `
      <div class="coe-plugin-grid">
        <div class="coe-panel" style="grid-column:1 / -1;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:8px;">
            <h3 style="margin:0;">Deterministic Harness Graph &amp; Scrubbable Replay</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="coe-act active" id="ag-tr-sd" type="button">ShiftDispatch</button>
              <button class="coe-act" id="ag-tr-c1" type="button">Callan Wave 1 &rarr; 2</button>
              <button class="coe-act coe-act-teal" id="ag-play" type="button">Auto-Play</button>
              <button class="coe-act" id="ag-step" type="button">Step Next</button>
            </div>
          </div>
          <p id="ag-sum" class="coe-sub"></p>
          <svg id="ag-svg" viewBox="0 0 680 140" width="100%" style="background:#05070D;border:1px solid rgba(244,239,230,0.14);border-radius:8px;"></svg>
        </div>

        <div class="coe-panel">
          <h3>Active Transition Payload</h3>
          <div id="ag-detail" class="coe-sub" style="color:#F4EFE6;"></div>
          <pre id="ag-json" class="coe-log-box" style="margin:0;color:#FAD685;"></pre>
        </div>

        <div class="coe-panel">
          <h3>Verified Evaluation Receipts</h3>
          <div id="ag-bars"></div>
        </div>
      </div>
    `;

    const render = () => {
      const trace = EVAL_TRACES[activeKey];
      container.querySelector('#ag-sum').textContent = trace.summary;
      container.querySelector('#ag-tr-sd').classList.toggle('active', activeKey === 'shiftdispatch');
      container.querySelector('#ag-tr-c1').classList.toggle('active', activeKey === 'callan_wave1');

      const svg = container.querySelector('#ag-svg');
      svg.innerHTML = trace.steps.map((s, i) => {
        const x = 18 + i * 166;
        const isAct = i === stepIdx;
        const stroke = s.status === 'FLAGGED' ? '#FCA5A5' : isAct ? '#FAD685' : '#5EEAD4';
        const fill = isAct ? 'rgba(250,214,133,0.16)' : 'rgba(12,19,32,0.92)';
        const arrow = i < trace.steps.length - 1
          ? `<line x1="${x + 146}" y1="70" x2="${x + 166}" y2="70" stroke="${i < stepIdx ? '#5EEAD4' : 'rgba(244,239,230,0.28)'}" stroke-width="${i < stepIdx ? 2.4 : 1.4}"/>`
          : '';
        return `
          ${arrow}
          <g data-idx="${i}" style="cursor:pointer;">
            <rect x="${x}" y="28" width="146" height="84" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="${isAct ? 2.4 : 1.2}"/>
            <text x="${x + 73}" y="56" fill="#F4EFE6" font-family="JetBrains Mono, monospace" font-size="11" text-anchor="middle">${s.stage}</text>
            <text x="${x + 73}" y="76" fill="${stroke}" font-family="JetBrains Mono, monospace" font-size="10.5" text-anchor="middle">${s.state}</text>
            <text x="${x + 73}" y="97" fill="#9BA6B6" font-family="JetBrains Mono, monospace" font-size="10" text-anchor="middle">${s.status} (${s.latencyMs}ms)</text>
          </g>
        `;
      }).join('');

      const cur = trace.steps[stepIdx];
      container.querySelector('#ag-detail').innerHTML = `<strong>[${cur.stage} / ${cur.state}]</strong> ${cur.detail}`;
      container.querySelector('#ag-json').textContent = JSON.stringify(JSON.parse(cur.payload), null, 2);

      container.querySelector('#ag-bars').innerHTML = trace.bars.map((b) => `
        <div style="margin-bottom:10px;">
          <div class="coe-kv" style="border:none;padding:0 0 4px;"><span>${b.label}</span><strong>${b.val.toFixed(2)}%</strong></div>
          <div class="coe-bar-track"><div class="coe-bar-fill ${b.cls}" style="width:${b.val}%;"></div></div>
        </div>
      `).join('');

      svg.querySelectorAll('g[data-idx]').forEach((g) => {
        lease.on(g, 'click', () => { stepIdx = Number(g.getAttribute('data-idx')); render(); });
      });
      bus.emit('coe:agent-trace-step', { trace: activeKey, stepIdx });
    };

    lease.interval(() => {
      if (!playing) return;
      stepIdx = (stepIdx + 1) % EVAL_TRACES[activeKey].steps.length;
      render();
    }, 1500);

    const playBtn = container.querySelector('#ag-play');
    lease.on(playBtn, 'click', () => {
      playing = !playing;
      playBtn.textContent = playing ? 'Pause' : 'Auto-Play';
      playBtn.classList.toggle('active', playing);
    });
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
    return 'Interactive state-machine debugger with playable transition timeline, JSON payload inspector, and verified ShiftDispatch and Callan evaluation benchmarks.';
  }
};
