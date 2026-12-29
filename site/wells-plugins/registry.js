// Registry mapping all 19 verified VOID_WELLS from site/regions.json to live interactive plugins
import cyber from './cyber.js';
import agents from './agents.js';
import swarm from './swarm.js';
import preincarnation from './preincarnation.js';
import games from './games.js';
import music from './music.js';
import poetry from './poetry.js';
import otter from './otter.js';
import inventions from './inventions.js';
import lordai from './lordai.js';
import historySilo from './history-silo.js';

function createStructuredWellPlugin(id, title, arm, subtitle, highlights) {
  return {
    id,
    slug: id,
    title,
    arm,
    subtitle,
    mountObservatory(container) {
      container.innerHTML = `
        <div class="coe-panel">
          <h3>${title}</h3>
          <p class="coe-sub">${subtitle}</p>
          <ul style="margin:10px 0 0 18px;padding:0;color:#EDE6D6;font-size:13.5px;line-height:1.7;">
            ${highlights.map((h) => `<li>${h}</li>`).join('')}
          </ul>
        </div>
      `;
    },
    unmount() {},
    renderStaticSummary() {
      return subtitle;
    }
  };
}

export const WELL_PLUGINS = {
  meditation: { ...poetry, id: 'meditation', slug: 'meditation', title: 'Meditation: Biometric Breathwork & Acoustic Field', arm: 'Central Ajna' },
  poetry,
  cyber,
  agents,
  swarm,
  preincarnation,
  games,
  music,
  otter,
  homestead: { ...otter, id: 'homestead', slug: 'homestead', title: 'The Homestead: Vermont Watershed & Off-Grid Telemetry', arm: 'Port Orion' },
  inventions,
  lordai,
  fallout: historySilo,
  history: { ...historySilo, id: 'history', slug: 'history', title: 'The Agora: Primary-Source Systems Chronology', arm: 'Starboard Perseus' },
  fog: createStructuredWellPlugin(
    'fog',
    'Late Night Brain Fog',
    'Port Orion',
    'Long-form midnight audio essays and late-night cognitive drift experiments.',
    ['Static episode architecture with zero-bloat audio delivery.', 'Accessible transcript-first publishing with WCAG 2.2 AAA dark typography.']
  ),
  sales: createStructuredWellPlugin(
    'sales',
    'Consultative Craft',
    'Starboard Perseus',
    'Systems-level discovery, technical territory modeling, and consultative engineering.',
    ['Diagnostic discovery frameworks built around measurable customer bottlenecks.', 'Clear technical translation between field operations and software architecture.']
  ),
  streamkill: createStructuredWellPlugin(
    'streamkill',
    'StreamKill',
    'Port Orion',
    'Subscription leak detection and recurring-charge audit prototype.',
    ['Deterministic recurring-billing pattern detection without opaque third-party trackers.', 'Actionable cancellation and audit checklists designed for clarity.']
  ),
  absurd: createStructuredWellPlugin(
    'absurd',
    'The Absurd',
    'Port Orion',
    'Existential humor, paradoxes, and playful creative coding anomalies.',
    ['Celebrates deliberate creative strangeness alongside rigorous engineering.', 'Home to experimental micro-shaders and generative linguistic toys.']
  ),
  fermentation: createStructuredWellPlugin(
    'fermentation',
    'Fermentation',
    'Starboard Perseus',
    'Scratch culinary chemistry, wild cultures, and slow biological transformations.',
    ['Temperature, salinity, and time curves modeled like deterministic state machines.', 'From lacto-fermentation logs to sourdough hydration calculations.']
  )
};

export const WELL_ALIASES = {
  perception: 'lordai'
};

export function resolveWellPlugin(slug) {
  const key = WELL_ALIASES[slug] || slug;
  return WELL_PLUGINS[key] || null;
}

export function listWellPlugins() {
  return Object.values(WELL_PLUGINS);
}
