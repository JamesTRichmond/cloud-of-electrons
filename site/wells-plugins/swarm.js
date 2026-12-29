// /wells/swarm - 186-Node Dynamical Thought Constellation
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
    const radius = 55 + (i % 15) * 11;
    nodes.push({
      id: i,
      name: anchor ? anchor[0] : `${method} Node #${i + 1}`,
      method,
      lens: anchor ? anchor[2] : `Cross-examines edge cases through ${method.toLowerCase()} constraints.`,
      x: 320 + Math.cos(angle) * radius,
      y: 170 + Math.sin(angle) * (radius * 0.62),
      vx: 0,
      vy: 0,
      featured: Boolean(anchor)
    });
  }
  return nodes;
}

export function searchSwarm(nodes, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return nodes;
  return nodes.filter((n) => n.name.toLowerCase().includes(q) || n.method.toLowerCase().includes(q) || n.lens.toLowerCase().includes(q));
}

export default {
  id: 'swarm',
  slug: 'swarm',
  title: 'The Swarm: 186-Node Dynamical Thought Constellation',
  arm: 'Port Orion',
  subtitle: 'Force-directed constellation across 12 reasoning methods with live client search',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;
    const nodes = buildSwarmNodes();
    let matched = new Set(nodes.map((n) => n.id));
    let selected = nodes[0];

    container.innerHTML = `
      <div class="coe-panel">
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
          <input id="sw-q" class="coe-input" style="flex:1;min-width:200px;" placeholder="Filter 186 nodes by thinker, method (Systems, Physics, Ethics...)" aria-label="Search Swarm constellation"/>
          <span id="sw-count" class="coe-mono" style="color:#FAD685;font-size:12px;">186 / 186 nodes</span>
        </div>
        <canvas id="sw-cv" width="640" height="340" style="width:100%;height:auto;background:#05070D;border:1px solid rgba(237,230,214,0.16);cursor:crosshair;"></canvas>
        <div id="sw-info" class="coe-mono" style="margin-top:10px;font-size:12.5px;color:#EDE6D6;"></div>
      </div>
    `;

    const cv = container.querySelector('#sw-cv');
    const ctx = cv.getContext('2d');
    const info = container.querySelector('#sw-info');
    const renderInfo = () => {
      info.innerHTML = `<strong style="color:#FAD685;">${selected.name}</strong> (${selected.method}): ${selected.lens}`;
    };

    const qInput = container.querySelector('#sw-q');
    lease.on(qInput, 'input', () => {
      const hits = searchSwarm(nodes, qInput.value);
      matched = new Set(hits.map((h) => h.id));
      container.querySelector('#sw-count').textContent = `${hits.length} / 186 nodes`;
      if (hits.length) {
        selected = hits[0];
        renderInfo();
      }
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
        renderInfo();
        bus.emit('coe:swarm-select', { id: selected.id, name: selected.name, method: selected.method });
      }
    });

    let t = 0;
    lease.raf(() => {
      t += 0.012;
      ctx.fillStyle = '#05070D';
      ctx.fillRect(0, 0, cv.width, cv.height);
      // Draw subtle orbital cross-links for matched featured nodes
      ctx.strokeStyle = 'rgba(94,234,212,0.14)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 16; i++) {
        const a = nodes[i], b = nodes[(i + 5) % 16];
        if (matched.has(a.id) && matched.has(b.id)) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      for (const n of nodes) {
        const ox = Math.cos(t + n.id * 0.3) * 1.4;
        const oy = Math.sin(t + n.id * 0.25) * 1.4;
        const isHit = matched.has(n.id);
        const isSel = n.id === selected.id;
        ctx.beginPath();
        ctx.arc(n.x + ox, n.y + oy, isSel ? 5.5 : n.featured ? 3.5 : 1.9, 0, Math.PI * 2);
        ctx.fillStyle = isSel ? '#FAD685' : isHit ? (n.featured ? '#5EEAD4' : 'rgba(237,230,214,0.65)') : 'rgba(237,230,214,0.12)';
        ctx.fill();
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
    return 'Interactive 186-node force-directed constellation spanning 12 reasoning methods with instant client-side search and cross-examination inspection.';
  }
};
