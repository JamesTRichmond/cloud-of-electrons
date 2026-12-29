// /wells/otter & /wells/homestead - Otter Creek Homelab Public Digital Twin (Zero Private IPs)
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

export const PUBLIC_TOPOLOGY = [
  { name: 'Midgard', role: 'Proxmox VE Orchestration & CI Host', spec: 'Ryzen 7 / 64 GB DDR5 / 4 LXC + DMZ VM', status: 'ONLINE', util: 42 },
  { name: 'Yggdrasil', role: 'Dedicated Local LLM Inference Node', spec: 'Apple Silicon M4 Pro / 48 GB Unified', status: 'ONLINE', util: 68 },
  { name: 'Mimir', role: 'Ephemeral Bare-Metal Sandbox Hypervisor', spec: 'Isolated CI/CD & DFIR Sandbox VMs', status: 'STANDBY', util: 19 }
];

export default {
  id: 'otter',
  slug: 'otter',
  title: 'Otter Creek: Homelab Digital Twin & Vermont Ambient Bridge',
  arm: 'Starboard Perseus',
  subtitle: 'Sanitized zero-secret 3-node hardware topology with live seasonal palette coupling',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;

    container.innerHTML = `
      <div class="coe-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <h3>Sanitized Public Cluster Topology (Zero Private IPs)</h3>
          <select id="ot-season" class="coe-input" style="width:auto;" aria-label="Vermont Watershed Season">
            <option value="winter">Addison Winter (Frost Cyan)</option>
            <option value="autumn">Champlain Autumn (Amber Gold)</option>
            <option value="spring">Otter Creek Thaw (Emerald)</option>
          </select>
        </div>
        <canvas id="ot-cv" width="640" height="220" style="width:100%;height:auto;background:#05070D;border:1px solid rgba(250,214,133,0.25);"></canvas>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-top:12px;">
          ${PUBLIC_TOPOLOGY.map((n) => `
            <div style="border-top:1px solid rgba(237,230,214,0.18);padding-top:8px;">
              <strong style="color:#FAD685;">${n.name}</strong> <span class="coe-mono" style="color:#7CF2DF;font-size:11px;">[${n.status}]</span>
              <div style="font-size:12.5px;color:#EDE6D6;">${n.role}</div>
              <div class="coe-mono" style="font-size:11.5px;color:#A4AEBC;">${n.spec}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    const cv = container.querySelector('#ot-cv');
    const ctx = cv.getContext('2d');
    const seasonSel = container.querySelector('#ot-season');
    let accent = '#5EEAD4', t = 0;

    lease.on(seasonSel, 'change', () => {
      accent = seasonSel.value === 'autumn' ? '#FAD685' : seasonSel.value === 'spring' ? '#34D399' : '#5EEAD4';
      bus.emit('coe:ambient-season', { season: seasonSel.value, accent });
    });

    const coords = [{ x: 140, y: 110 }, { x: 320, y: 95 }, { x: 500, y: 115 }];
    lease.raf(() => {
      t += 0.03;
      ctx.fillStyle = '#05070D';
      ctx.fillRect(0, 0, cv.width, cv.height);
      // Animated mesh packets
      ctx.strokeStyle = 'rgba(237,230,214,0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(coords[0].x, coords[0].y);
      ctx.lineTo(coords[1].x, coords[1].y);
      ctx.lineTo(coords[2].x, coords[2].y);
      ctx.stroke();

      const p = (Math.sin(t) + 1) / 2;
      const px = coords[0].x + (coords[1].x - coords[0].x) * p;
      const py = coords[0].y + (coords[1].y - coords[0].y) * p;
      ctx.fillStyle = accent;
      ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();

      PUBLIC_TOPOLOGY.forEach((n, i) => {
        const c = coords[i];
        const pulse = Math.sin(t + i * 2) * 3;
        ctx.strokeStyle = i === 1 ? accent : '#FAD685';
        ctx.lineWidth = 2;
        ctx.strokeRect(c.x - 42, c.y - 26, 84, 52);
        ctx.fillStyle = '#F2ECE1';
        ctx.font = '600 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(n.name, c.x, c.y - 2);
        ctx.fillStyle = accent;
        ctx.font = '11px JetBrains Mono, monospace';
        ctx.fillText(`${Math.round(n.util + pulse)}% load`, c.x, c.y + 16);
      });
    });
  },

  unmount() {
    if (this._lease) {
      this._lease.releaseAll();
      this._lease = null;
    }
  },

  renderStaticSummary() {
    return 'Zero-secret public digital twin of the Otter Creek Homelab (Midgard, Yggdrasil, Mimir) with Vermont seasonal palette coupling.';
  }
};
