// /wells/preincarnation - Playable 14-Winter Generational Addison County RPG Slice
import { ResourceLeaseManager } from '../observatory/well-sdk.js';

export const WINTERS_PER_DEATH = 14;

export function advanceGenerationState(state) {
  const nextGen = (state.generation || 1) + 1;
  const nextYear = (state.year || 1842) + WINTERS_PER_DEATH;
  const riverShift = ((state.riverShift || 0) + 1) % 3;
  const shrinesRestored = state.shrinesRestored || 0;
  return {
    ...state,
    generation: nextGen,
    year: nextYear,
    riverShift,
    ruinsCount: Math.min(8, (state.ruinsCount || 1) + 1),
    log: `Generation ${nextGen} (${nextYear}): ${WINTERS_PER_DEATH} winters passed along Otter Creek. The Marble Vein shifted.`
  };
}

export default {
  id: 'preincarnation',
  slug: 'preincarnation',
  title: 'Preincarnation: 14-Winter Generational RPG Slice',
  arm: 'Port Orion',
  subtitle: 'SNES-style Addison County top-down engine where death advances the world by 14 winters',
  _lease: null,

  mountObservatory(container, bus) {
    this.unmount();
    const lease = new ResourceLeaseManager();
    this._lease = lease;

    const STORAGE_KEY = 'coe_preincarnation_state_v1';
    let world = { generation: 1, year: 1842, riverShift: 0, ruinsCount: 1, shrinesRestored: 0, log: 'Explore Otter Creek & the Marble Vein. Use WASD or buttons.' };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && saved.generation) world = saved;
    } catch (_) {}

    let px = 4, py = 4;
    const cols = 16, rows = 10, tile = 28;
    const shrine = { x: 12, y: 3 };
    const hazard = { x: 8, y: 7 };

    container.innerHTML = `
      <div class="coe-panel">
        <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:flex-start;">
          <canvas id="pre-cv" width="${cols * tile}" height="${rows * tile}" style="background:#0B1218;border:1px solid rgba(94,234,212,0.35);max-width:100%;"></canvas>
          <div style="flex:1;min-width:190px;">
            <div class="coe-kv"><span>Generation</span><strong id="pre-gen">${world.generation}</strong></div>
            <div class="coe-kv"><span>Addison Year</span><strong id="pre-yr">${world.year}</strong></div>
            <div class="coe-kv"><span>Shrines Lit</span><strong id="pre-sh">${world.shrinesRestored}</strong></div>
            <div class="coe-kv"><span>Weathered Ruins</span><strong id="pre-ru">${world.ruinsCount}</strong></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px;">
              <button class="coe-act" id="pre-u" type="button">North</button>
              <button class="coe-act" id="pre-l" type="button">West</button>
              <button class="coe-act" id="pre-d" type="button">South</button>
              <button class="coe-act" id="pre-r" type="button">East</button>
              <button class="coe-act" id="pre-die" type="button">Pass 14 Winters</button>
            </div>
            <p id="pre-log" class="coe-mono" style="margin-top:10px;font-size:12px;color:#FAD685;">${world.log}</p>
          </div>
        </div>
      </div>
    `;

    const cv = container.querySelector('#pre-cv');
    const ctx = cv.getContext('2d');

    const save = () => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(world)); } catch (_) {}
    };

    const syncHud = () => {
      container.querySelector('#pre-gen').textContent = String(world.generation);
      container.querySelector('#pre-yr').textContent = String(world.year);
      container.querySelector('#pre-sh').textContent = String(world.shrinesRestored);
      container.querySelector('#pre-ru').textContent = String(world.ruinsCount);
      container.querySelector('#pre-log').textContent = world.log;
    };

    const draw = () => {
      ctx.fillStyle = '#0D171F';
      ctx.fillRect(0, 0, cv.width, cv.height);
      // Otter Creek river shifts slightly each generation
      const riverX = 6 + world.riverShift;
      for (let y = 0; y < rows; y++) {
        ctx.fillStyle = '#163A4A';
        ctx.fillRect(riverX * tile, y * tile, tile, tile);
      }
      // Marble Vein bridge
      ctx.fillStyle = '#8A8374';
      ctx.fillRect(riverX * tile, 4 * tile, tile, tile);
      // Ruins accumulate across generations
      ctx.fillStyle = 'rgba(237,230,214,0.28)';
      for (let i = 0; i < world.ruinsCount; i++) {
        ctx.fillRect(((i * 3 + 1) % cols) * tile + 4, ((i * 2 + 1) % rows) * tile + 4, tile - 8, tile - 8);
      }
      // Shrine (gold)
      ctx.fillStyle = '#FAD685';
      ctx.fillRect(shrine.x * tile + 5, shrine.y * tile + 5, tile - 10, tile - 10);
      // Frost hazard (crimson)
      ctx.fillStyle = '#F87171';
      ctx.fillRect(hazard.x * tile + 6, hazard.y * tile + 6, tile - 12, tile - 12);
      // Player (teal)
      ctx.fillStyle = '#5EEAD4';
      ctx.fillRect(px * tile + 4, py * tile + 4, tile - 8, tile - 8);
    };

    const move = (dx, dy) => {
      const nx = Math.max(0, Math.min(cols - 1, px + dx));
      const ny = Math.max(0, Math.min(rows - 1, py + dy));
      px = nx; py = ny;
      if (px === shrine.x && py === shrine.y) {
        world.shrinesRestored += 1;
        world.log = `Marble Vein shrine lit in ${world.year}! Total lit: ${world.shrinesRestored}.`;
        save(); syncHud();
      } else if (px === hazard.x && py === hazard.y) {
        world = advanceGenerationState(world);
        px = 2; py = 4;
        save(); syncHud();
        bus.emit('coe:preincarnation-winter', { generation: world.generation, year: world.year });
      }
      draw();
    };

    lease.on(container.querySelector('#pre-u'), 'click', () => move(0, -1));
    lease.on(container.querySelector('#pre-d'), 'click', () => move(0, 1));
    lease.on(container.querySelector('#pre-l'), 'click', () => move(-1, 0));
    lease.on(container.querySelector('#pre-r'), 'click', () => move(1, 0));
    lease.on(container.querySelector('#pre-die'), 'click', () => {
      world = advanceGenerationState(world);
      px = 2; py = 4;
      save(); syncHud(); draw();
      bus.emit('coe:preincarnation-winter', { generation: world.generation, year: world.year });
    });
    lease.on(window, 'keydown', (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'w' || e.key === 'W') move(0, -1);
      else if (e.key === 's' || e.key === 'S') move(0, 1);
      else if (e.key === 'a' || e.key === 'A') move(-1, 0);
      else if (e.key === 'd' || e.key === 'D') move(1, 0);
    });

    draw();
  },

  unmount() {
    if (this._lease) {
      this._lease.releaseAll();
      this._lease = null;
    }
  },

  renderStaticSummary() {
    return 'Playable top-down Addison County vertical slice where each death advances the world state by 14 winters with persistent generational mutations.';
  }
};
