// /wells/preincarnation V2 - Generational Addison County RPG Slice with Lineage Log & Animated River
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

export const WINTERS_PER_DEATH = 14;

export function advanceGenerationState(state) {
  const nextGen = (state.generation || 1) + 1;
  const nextYear = (state.year || 1842) + WINTERS_PER_DEATH;
  const riverShift = ((state.riverShift || 0) + 1) % 3;
  const shrinesRestored = state.shrinesRestored || 0;
  const history = Array.isArray(state.history) ? state.history.slice(0, 5) : [];
  history.unshift(`Gen ${nextGen} (${nextYear}): 14 winters passed. Otter Creek shifted.`);
  return {
    ...state,
    generation: nextGen,
    year: nextYear,
    riverShift,
    ruinsCount: Math.min(8, (state.ruinsCount || 1) + 1),
    history,
    log: `Generation ${nextGen} (${nextYear}): ${WINTERS_PER_DEATH} winters passed along Otter Creek. The Marble Vein shifted.`
  };
}

export default {
  id: 'preincarnation',
  slug: 'preincarnation',
  title: 'Preincarnation: 14-Winter Generational RPG Slice',
  arm: 'Port Orion',
  subtitle: 'Addison County generational engine with animated Otter Creek, snow drift, and lineage chronicle',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;

    const STORAGE_KEY = 'coe_preincarnation_state_v2';
    const initial = { generation: 1, year: 1842, riverShift: 0, ruinsCount: 1, shrinesRestored: 0, history: ['Gen 1 (1842): First traveler reached Otter Creek.'], log: 'Explore Otter Creek & the Marble Vein. Use WASD or controls.' };
    let world = { ...initial };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && saved.generation) world = saved;
    } catch (_) {}

    let px = 4, py = 4;
    const cols = 16, rows = 10, tile = 28;
    const shrine = { x: 12, y: 3 };
    const hazard = { x: 8, y: 7 };
    const snow = Array.from({ length: 28 }, () => ({ x: Math.random() * cols * tile, y: Math.random() * rows * tile, s: Math.random() * 0.6 + 0.3 }));

    container.innerHTML = `
      <div class="coe-panel">
        <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start;">
          <canvas id="pre-cv" width="${cols * tile}" height="${rows * tile}" style="background:#0B1218;border:1px solid rgba(94,234,212,0.38);border-radius:8px;max-width:100%;"></canvas>
          <div style="flex:1;min-width:210px;">
            <div class="coe-kv"><span>Generation</span><strong id="pre-gen">${world.generation}</strong></div>
            <div class="coe-kv"><span>Addison Year</span><strong id="pre-yr">${world.year}</strong></div>
            <div class="coe-kv"><span>Shrines Lit</span><strong id="pre-sh">${world.shrinesRestored}</strong></div>
            <div class="coe-kv"><span>Weathered Ruins</span><strong id="pre-ru">${world.ruinsCount}</strong></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin:12px 0;">
              <button class="coe-act" id="pre-u" type="button">N</button>
              <button class="coe-act" id="pre-l" type="button">W</button>
              <button class="coe-act" id="pre-d" type="button">S</button>
              <button class="coe-act" id="pre-r" type="button">E</button>
              <button class="coe-act coe-act-teal" id="pre-die" type="button">+14 Winters</button>
              <button class="coe-act" id="pre-reset" type="button">Reset</button>
            </div>
            <div id="pre-log" class="coe-log-box"></div>
          </div>
        </div>
      </div>
    `;

    const cv = container.querySelector('#pre-cv');
    const ctx = cv.getContext('2d');
    const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(world)); } catch (_) {} };
    const syncHud = () => {
      container.querySelector('#pre-gen').textContent = String(world.generation);
      container.querySelector('#pre-yr').textContent = String(world.year);
      container.querySelector('#pre-sh').textContent = String(world.shrinesRestored);
      container.querySelector('#pre-ru').textContent = String(world.ruinsCount);
      container.querySelector('#pre-log').innerHTML = (world.history || [world.log]).map((h) => `<div>${h}</div>`).join('');
    };

    let t = 0;
    const draw = () => {
      t += 0.04;
      ctx.fillStyle = '#0D1921';
      ctx.fillRect(0, 0, cv.width, cv.height);
      // Subtle grass/pine texture tiles
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if ((x + y) % 2 === 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.02)';
            ctx.fillRect(x * tile, y * tile, tile, tile);
          }
        }
      }
      // Animated Otter Creek river
      const riverX = 6 + world.riverShift;
      for (let y = 0; y < rows; y++) {
        ctx.fillStyle = '#153E52';
        ctx.fillRect(riverX * tile, y * tile, tile, tile);
        ctx.fillStyle = 'rgba(124,242,223,0.32)';
        const wy = ((y * tile + t * 18) % (rows * tile));
        ctx.fillRect(riverX * tile + 7, wy, 12, 2);
      }
      // Stone bridge
      ctx.fillStyle = '#9E9689';
      ctx.fillRect(riverX * tile, 4 * tile, tile, tile);
      // Ruins
      ctx.fillStyle = 'rgba(244,239,230,0.32)';
      for (let i = 0; i < world.ruinsCount; i++) {
        ctx.fillRect(((i * 3 + 1) % cols) * tile + 4, ((i * 2 + 1) % rows) * tile + 4, tile - 8, tile - 8);
      }
      // Shrine with glow
      const glow = 0.5 + 0.5 * Math.sin(t * 2);
      ctx.fillStyle = `rgba(250,214,133,${0.25 + glow * 0.25})`;
      ctx.beginPath(); ctx.arc(shrine.x * tile + tile / 2, shrine.y * tile + tile / 2, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FAD685';
      ctx.fillRect(shrine.x * tile + 6, shrine.y * tile + 6, tile - 12, tile - 12);
      // Frost hazard
      ctx.fillStyle = '#F87171';
      ctx.fillRect(hazard.x * tile + 6, hazard.y * tile + 6, tile - 12, tile - 12);
      // Player
      ctx.fillStyle = '#5EEAD4';
      ctx.fillRect(px * tile + 5, py * tile + 5, tile - 10, tile - 10);
      // Snow drift
      ctx.fillStyle = 'rgba(244,239,230,0.45)';
      for (const s of snow) {
        s.y = (s.y + s.s) % (rows * tile);
        s.x = (s.x + Math.sin(t + s.y * 0.05) * 0.25 + cols * tile) % (cols * tile);
        ctx.fillRect(s.x, s.y, 2, 2);
      }
    };

    const move = (dx, dy) => {
      px = Math.max(0, Math.min(cols - 1, px + dx));
      py = Math.max(0, Math.min(rows - 1, py + dy));
      if (px === shrine.x && py === shrine.y) {
        world.shrinesRestored += 1;
        world.history = [`Gen ${world.generation} (${world.year}): Marble Vein shrine lit!`, ...(world.history || [])].slice(0, 5);
        save(); syncHud();
      } else if (px === hazard.x && py === hazard.y) {
        world = advanceGenerationState(world);
        px = 2; py = 4;
        save(); syncHud();
        bus.emit('coe:preincarnation-winter', { generation: world.generation, year: world.year });
      }
    };

    lease.on(container.querySelector('#pre-u'), 'click', () => move(0, -1));
    lease.on(container.querySelector('#pre-d'), 'click', () => move(0, 1));
    lease.on(container.querySelector('#pre-l'), 'click', () => move(-1, 0));
    lease.on(container.querySelector('#pre-r'), 'click', () => move(1, 0));
    lease.on(container.querySelector('#pre-die'), 'click', () => {
      world = advanceGenerationState(world);
      px = 2; py = 4;
      save(); syncHud();
      bus.emit('coe:preincarnation-winter', { generation: world.generation, year: world.year });
    });
    lease.on(container.querySelector('#pre-reset'), 'click', () => {
      world = { ...initial, history: [...initial.history] };
      px = 4; py = 4;
      save(); syncHud();
    });
    lease.on(window, 'keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'w' || e.key === 'W') move(0, -1);
      else if (e.key === 's' || e.key === 'S') move(0, 1);
      else if (e.key === 'a' || e.key === 'A') move(-1, 0);
      else if (e.key === 'd' || e.key === 'D') move(1, 0);
    });

    lease.raf(draw);
    syncHud();
  },

  unmount() {
    if (this._lease) {
      this._lease.releaseAll();
      this._lease = null;
    }
  },

  renderStaticSummary() {
    return 'Playable top-down Addison County vertical slice with animated Otter Creek, snow drift, lineage chronicle, and 14-winter generational mutations.';
  }
};
