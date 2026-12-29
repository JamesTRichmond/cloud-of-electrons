// /wells/swarm V2 - 186-Node Dynamical Thought Constellation with Method Pills & Convene-Debate Triad
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

export const METHODS = [
  'Questioning', 'Systems', 'Physics', 'Craft',
  'Strategy', 'Ethics', 'Computation', 'Aesthetics',
  'History', 'Synthesis', 'Empiricism', 'Paradox'
];

const ANCHOR_THINKERS = [
  ['Socrates', 'Questioning', 'Expose hidden premises before accepting any framing.'],
  ['Aristotle', 'Systems', 'Classify causes and structure into durable taxonomies.'],
  ['Richard Feynman', 'Physics', 'Verify understanding by rebuilding from first principles.'],
  ['Ada Lovelace', 'Computation', 'See symbolic engines as general-purpose creative instruments.'],
  ['Claude Shannon', 'Computation', 'Quantify signal, entropy, and channel capacity cleanly.'],
  ['Alan Turing', 'Computation', 'Formalize decidability and adversarial machine tests.'],
  ['Sun Tzu', 'Strategy', 'Shape terrain and constraints before committing force.'],
  ['Hannah Arendt', 'Ethics', 'Audit institutional accountability and human judgment.'],
  ['Leonardo da Vinci', 'Craft', 'Fuse anatomy, optics, and mechanical prototyping.'],
  ['Hypatia', 'Synthesis', 'Bridge mathematical rigor with clear public teaching.'],
  ['Ibn Khaldun', 'History', 'Track structural cycles behind institutional rise and decay.'],
  ['Niels Bohr', 'Paradox', 'Hold complementary models without collapsing nuance.'],
  ['Grace Hopper', 'Systems', 'Turn human-readable abstractions into reliable compilers.'],
  ['John von Neumann', 'Systems', 'Unify game theory, architecture, and cellular automata.'],
  ['Emmy Noether', 'Physics', 'Find the conservation law implied by every symmetry.'],
  ['Marie Curie', 'Empiricism', 'Isolate the signal through relentless experimental hygiene.']
];

export function buildSwarmNodes() {
  const nodes = [];
  for (let i = 0; i < 186; i++) {
    const methodIdx = i % METHODS.length;
    const method = METHODS[methodIdx];
    const anchor = ANCHOR_THINKERS[i];
    const angle = (methodIdx / METHODS.length) * Math.PI * 2 + (Math.floor(i / 12) * 0.14);
    const radius = 56 + (i % 15) * 11;
    nodes.push({
      id: i,
      name: anchor ? anchor[0] : `${method} Node #${i + 1}`,
      method,
      lens: anchor ? anchor[2] : `Cross-examines edge cases through ${method.toLowerCase()} constraints.`,
      x: 320 + Math.cos(angle) * radius,
      y: 170 + Math.sin(angle) * (radius * 0.62),
      featured: Boolean(anchor)
    });
  }
  return nodes;
}

export function searchSwarm(nodes, query, methodFilter = 'All') {
  const q = String(query || '').trim().toLowerCase();
  return nodes.filter((n) => {
    const mOk = methodFilter === 'All' || n.method === methodFilter;
    const qOk = !q || n.name.toLowerCase().includes(q) || n.method.toLowerCase().includes(q) || n.lens.toLowerCase().includes(q);
    return mOk && qOk;
  });
}

export function conveneDebateTriad(nodes) {
  const featured = nodes.filter((n) => n.featured);
  const picked = [];
  const usedMethods = new Set();
  for (let attempt = 0; attempt < 60 && picked.length < 3; attempt++) {
    const cand = featured[Math.floor(Math.random() * featured.length)];
    if (!usedMethods.has(cand.method)) {
      usedMethods.add(cand.method);
      picked.push(cand);
    }
  }
  return picked;
}

export default {
  id: 'swarm',
  slug: 'swarm',
  title: 'The Swarm: 186-Node Dynamical Thought Constellation',
  arm: 'Port Orion',
  subtitle: '12-method force constellation with live search, filter pills, and Debate Triad synthesis',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;
    const nodes = buildSwarmNodes();
    let methodFilter = 'All';
    let matched = new Set(nodes.map((n) => n.id));
    let selected = nodes[0];
    let triad = [];

    container.innerHTML = `
      <div class="coe-panel">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">
          <input id="sw-q" class="coe-input" style="flex:1;min-width:200px;" placeholder="Search 186 thinkers or reasoning lenses..." aria-label="Search Swarm constellation"/>
          <button class="coe-act coe-act-teal" id="sw-debate" type="button">Convene Debate Triad</button>
          <span id="sw-count" class="coe-badge">186 / 186</span>
        </div>
        <div class="coe-pill-row" id="sw-pills">
          <button type="button" class="coe-pill sel" data-m="All">All 12</button>
          ${METHODS.map((m) => `<button type="button" class="coe-pill" data-m="${m}">${m}</button>`).join('')}
        </div>
        <canvas id="sw-cv" width="640" height="340" style="width:100%;height:auto;background:#05070D;border:1px solid rgba(244,239,230,0.16);border-radius:8px;cursor:crosshair;"></canvas>
        <div id="sw-info" class="coe-log-box" style="margin-top:10px;color:#F4EFE6;"></div>
      </div>
    `;

    const cv = container.querySelector('#sw-cv');
    const ctx = cv.getContext('2d');
    const info = container.querySelector('#sw-info');
    const qInput = container.querySelector('#sw-q');

    const renderInfo = () => {
      if (triad.length === 3) {
        info.innerHTML = `<div style="color:#7CF2DF;margin-bottom:4px;"><strong>DEBATE TRIAD CONVENED:</strong></div>` +
          triad.map((n) => `<div><strong style="color:#FAD685;">${n.name}</strong> [${n.method}]: ${n.lens}</div>`).join('');
      } else {
        info.innerHTML = `<strong style="color:#FAD685;">${selected.name}</strong> (${selected.method}): ${selected.lens}`;
      }
    };

    const applyFilter = () => {
      const hits = searchSwarm(nodes, qInput.value, methodFilter);
      matched = new Set(hits.map((h) => h.id));
      container.querySelector('#sw-count').textContent = `${hits.length} / 186`;
      if (hits.length) selected = hits[0];
      triad = [];
      renderInfo();
    };

    lease.on(qInput, 'input', applyFilter);
    container.querySelectorAll('#sw-pills .coe-pill').forEach((pill) => {
      lease.on(pill, 'click', () => {
        methodFilter = pill.dataset.m;
        container.querySelectorAll('#sw-pills .coe-pill').forEach((p) => p.classList.toggle('sel', p === pill));
        applyFilter();
      });
    });

    lease.on(container.querySelector('#sw-debate'), 'click', () => {
      triad = conveneDebateTriad(nodes);
      renderInfo();
      bus.emit('coe:swarm-triad', { names: triad.map((n) => n.name) });
    });

    lease.on(cv, 'click', (e) => {
      const rect = cv.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * cv.width;
      const my = ((e.clientY - rect.top) / rect.height) * cv.height;
      let best = selected, bestD = 1e9;
      for (const n of nodes) {
        const d = Math.hypot(n.x - mx, n.y - my);
        if (d < bestD) { bestD = d; best = n; }
      }
      if (bestD < 28) {
        selected = best;
        triad = [];
        renderInfo();
        bus.emit('coe:swarm-select', { id: selected.id, name: selected.name, method: selected.method });
      }
    });

    let t = 0;
    lease.raf(() => {
      t += 0.014;
      ctx.fillStyle = '#05070D';
      ctx.fillRect(0, 0, cv.width, cv.height);

      // Draw subtle orbital cross-links
      ctx.strokeStyle = 'rgba(94,234,212,0.12)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 16; i++) {
        const a = nodes[i], b = nodes[(i + 5) % 16];
        if (matched.has(a.id) && matched.has(b.id)) {
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }

      // Draw Debate Triad glowing synthesis triangle
      if (triad.length === 3) {
        ctx.strokeStyle = 'rgba(250,214,133,0.75)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(triad[0].x, triad[0].y);
        ctx.lineTo(triad[1].x, triad[1].y);
        ctx.lineTo(triad[2].x, triad[2].y);
        ctx.closePath();
        ctx.stroke();
      }

      for (const n of nodes) {
        const ox = Math.cos(t + n.id * 0.3) * 1.4;
        const oy = Math.sin(t + n.id * 0.25) * 1.4;
        const isHit = matched.has(n.id);
        const isTriad = triad.some((x) => x.id === n.id);
        const isSel = n.id === selected.id;
        ctx.beginPath();
        ctx.arc(n.x + ox, n.y + oy, isTriad ? 6.5 : isSel ? 5.5 : n.featured ? 3.8 : 1.9, 0, Math.PI * 2);
        ctx.fillStyle = isTriad || isSel ? '#FAD685' : isHit ? (n.featured ? '#5EEAD4' : 'rgba(244,239,230,0.65)') : 'rgba(244,239,230,0.1)';
        ctx.fill();
        if (isTriad || isSel) {
          ctx.fillStyle = '#F4EFE6';
          ctx.font = '11px JetBrains Mono, monospace';
          ctx.fillText(n.name, n.x + ox + 9, n.y + oy + 4);
        }
      }
    });

    renderInfo();
  },

  unmount() {
    if (this._lease) {
      this._lease.releaseAll();
      this._lease = null;
    }
  },

  renderStaticSummary() {
    return 'Interactive 186-node force-directed constellation spanning 12 reasoning methods with live search, filter pills, and Debate Triad cross-examination synthesis.';
  }
};
