#!/usr/bin/env node
// V2 Dual-Surface Static SSR Atlas Generator (/wells/, /wells/<slug>/, /wells/perception/),
// sitemap.xml, llms.txt, and /api/observatory.json

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WELL_PLUGINS, WELL_ALIASES } from '../site/wells-plugins/registry.js';
import { renderRadarSvg } from '../site/observatory/plugin-host.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const siteDir = path.join(root, 'site');
const wellsDir = path.join(siteDir, 'wells');
const apiDir = path.join(siteDir, 'api');

fs.mkdirSync(wellsDir, { recursive: true });
fs.mkdirSync(apiDir, { recursive: true });

const regions = JSON.parse(fs.readFileSync(path.join(siteDir, 'regions.json'), 'utf8'));
const ORIGIN = 'https://jamestrichmond.com';

const ATLAS_CSS = `
:root{--bg:#05070D;--band:#0A101B;--ink:#F4EFE6;--ink2:#D4CEC2;--mute:#9BA6B6;--gold:#FAD685;--teal:#7CF2DF;--hair:rgba(244,239,230,0.14)}
*{box-sizing:border-box}
body{margin:0;padding:44px clamp(20px,7vw,96px) 84px;background:radial-gradient(ellipse 90% 45% at 50% 0%,rgba(250,214,133,0.08),transparent 62%),var(--bg);color:var(--ink);font:16.5px/1.68 Inter,-apple-system,sans-serif}
a{color:var(--teal);text-underline-offset:3px}
h1,h2,h3{font-family:'Space Grotesk',Inter,sans-serif;color:var(--ink);margin:0 0 12px;letter-spacing:-0.02em}
h1{font-size:clamp(2.1rem,4.4vw,3.3rem);line-height:1.1;color:var(--gold)}
.nav{display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin-bottom:32px;padding-bottom:14px;border-bottom:1px solid var(--hair);font-size:13.5px}
.nav a{text-decoration:none;color:var(--ink2);padding:4px 0}
.nav a:hover{color:var(--gold)}
.meta{font-family:'JetBrains Mono',monospace;font-size:12px;color:var(--mute);margin-bottom:20px}
.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:18px;margin:28px 0 32px;padding:18px 0;border-top:1px solid var(--hair);border-bottom:1px solid var(--hair)}
.metric-val{font-family:'Space Grotesk',sans-serif;font-size:2rem;font-weight:700;color:var(--gold);line-height:1.05}
.metric-lbl{font-family:'JetBrains Mono',monospace;font-size:11.5px;color:var(--mute);margin-top:4px}
.atlas-radar{border:1px solid var(--hair);border-radius:12px;background:radial-gradient(circle at 50% 50%,rgba(250,214,133,0.07),rgba(5,7,13,0.96) 68%);padding:14px 18px;margin:24px 0 36px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(285px,1fr));gap:20px;margin-top:20px}
.item{position:relative;border:1px solid var(--hair);border-radius:12px;padding:18px;background:linear-gradient(160deg,rgba(14,21,34,0.86),rgba(7,11,19,0.92));display:flex;flex-direction:column;justify-content:space-between;transition:border-color .18s,transform .18s}
.item:hover{border-color:rgba(250,214,133,0.55);transform:translateY(-2px)}
.item.port{border-top:1px solid rgba(94,234,212,0.42)}
.item.starboard{border-top:1px solid rgba(250,214,133,0.42)}
.btn{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border:1px solid rgba(250,214,133,.45);border-radius:7px;color:var(--gold);text-decoration:none;background:rgba(250,214,133,.1);font-size:13px}
.btn:hover{background:rgba(250,214,133,.22);color:var(--ink)}
.btn-teal{border-color:rgba(94,234,212,.45);color:var(--teal);background:rgba(94,234,212,.1)}
.btn-teal:hover{background:rgba(94,234,212,.22);color:var(--ink)}
.orb-nav{display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-top:42px;padding-top:20px;border-top:1px solid var(--hair)}
`;

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const manifestItems = [];

regions.forEach((region, idx) => {
  const slug = region.id;
  const plugin = WELL_PLUGINS[slug];
  if (!plugin) throw new Error(`Missing plugin registration for region: ${slug}`);
  const prev = regions[(idx - 1 + regions.length) % regions.length];
  const next = regions[(idx + 1) % regions.length];
  const url = `${ORIGIN}/wells/${slug}/`;
  const desc = plugin.renderStaticSummary();
  const prose = region.prose || region.lead || region.body || desc;

  manifestItems.push({
    id: slug,
    name: region.name || plugin.title,
    title: plugin.title,
    arm: plugin.arm,
    url,
    observatoryUrl: `${ORIGIN}/?well=${slug}`,
    summary: desc
  });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: plugin.title,
    applicationCategory: 'WebApplication',
    operatingSystem: 'Any (Browser)',
    url,
    description: desc,
    author: { '@type': 'Person', name: 'James Richmond', url: ORIGIN }
  };

  const wellHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(plugin.title)} | Cloud of Electrons</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(plugin.title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(plugin.title)}">
<meta name="twitter:description" content="${esc(desc)}">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<link rel="stylesheet" href="../../observatory/observatory.css">
<style>${ATLAS_CSS}</style>
</head>
<body>
<nav class="nav" aria-label="Observatory navigation">
  <a href="../../">3D Cloud of Electrons</a>
  <a href="../">All 19 Wells Atlas</a>
  <a href="../../?well=${esc(slug)}">Dock Inside 3D Galaxy</a>
  <a href="../../api/observatory.json">JSON / MCP Manifest</a>
</nav>
<main>
  <h1>${esc(plugin.title)}</h1>
  <div class="meta">Gravity Well: /wells/${esc(slug)} &middot; Spiral Arm: ${esc(plugin.arm)} &middot; WCAG 2.2 AAA Static Mirror + Progressive Hydration</div>
  <p style="max-width:68ch;color:var(--ink2);font-size:1.05rem;">${esc(desc)}</p>
  <p style="max-width:68ch;color:var(--mute);font-size:14.5px;">${esc(typeof prose === 'string' ? prose.slice(0, 420) : desc)}</p>
  <div id="well-live-root" style="margin-top:28px;"></div>
  <noscript><p class="meta">JavaScript is disabled. You are viewing the zero-JS semantic HTML mirror of /wells/${esc(slug)}.</p></noscript>

  <nav class="orb-nav" aria-label="Orbital navigation between wells">
    <a class="btn" href="../${esc(prev.id)}/">&larr; Previous: ${esc(prev.name || prev.id)}</a>
    <a class="btn btn-teal" href="../../?well=${esc(slug)}">Launch Inside 3D Observatory</a>
    <a class="btn" href="../${esc(next.id)}/">Next: ${esc(next.name || next.id)} &rarr;</a>
  </nav>
</main>
<script type="module">
import { COEBus } from '../../observatory/well-sdk.js';
import { resolveWellPlugin } from '../../wells-plugins/registry.js';
const root = document.getElementById('well-live-root');
const plugin = resolveWellPlugin(${JSON.stringify(slug)});
if (root && plugin) {
  const bus = new COEBus();
  plugin.mountObservatory(root, bus);
}
</script>
</body>
</html>`;

  const dir = path.join(wellsDir, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), wellHtml, 'utf8');
});

for (const [alias, target] of Object.entries(WELL_ALIASES)) {
  const aliasDir = path.join(wellsDir, alias);
  fs.mkdirSync(aliasDir, { recursive: true });
  const targetUrl = `../${target}/`;
  fs.writeFileSync(path.join(aliasDir, 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="refresh" content="0;url=${targetUrl}">
<link rel="canonical" href="${ORIGIN}/wells/${target}/">
<title>Redirecting to /wells/${target}/</title>
</head>
<body style="background:#05070D;color:#F4EFE6;font-family:sans-serif;padding:40px;">
<p>Redirecting to <a href="${targetUrl}" style="color:#7CF2DF;">/wells/${target}/</a>...</p>
</body>
</html>`, 'utf8');
}

// Convert radar SVG node groups to direct links for zero-JS atlas page
const atlasRadar = renderRadarSvg().replace(
  /<g class="coe-radar-node" data-slug="([^"]+)"([^>]*)>([\s\S]*?)<\/g>/g,
  '<a href="$1/" style="text-decoration:none;"><g class="coe-radar-node" data-slug="$1"$2>$3</g></a>'
);

const dirHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Observatory Atlas (19 Gravity Wells) | jamestrichmond.com</title>
<meta name="description" content="Astronomical atlas of all 19 interactive gravity wells and standalone micro-applications on jamestrichmond.com.">
<link rel="canonical" href="${ORIGIN}/wells/">
<meta property="og:title" content="Observatory Atlas (19 Gravity Wells) | jamestrichmond.com">
<meta property="og:description" content="Astronomical atlas of all 19 interactive gravity wells and standalone micro-applications on jamestrichmond.com.">
<meta name="twitter:card" content="summary_large_image">
<style>${ATLAS_CSS}</style>
</head>
<body>
<nav class="nav" aria-label="Observatory navigation">
  <a href="../">3D Cloud of Electrons</a>
  <a href="../security/">Security</a>
  <a href="../llms.txt">llms.txt</a>
  <a href="../api/observatory.json">JSON / MCP Manifest</a>
  <a href="../sitemap.xml">sitemap.xml</a>
</nav>
<main>
  <h1>Observatory Astronomical Atlas</h1>
  <p style="max-width:68ch;color:var(--ink2);font-size:1.1rem;">Nineteen interactive gravity wells distributed across the Starboard Perseus and Port Orion spiral arms. Every instrument runs 100% client-side with a zero-JavaScript semantic mirror.</p>

  <section class="metrics" aria-label="Observatory metrics">
    <div><div class="metric-val">19</div><div class="metric-lbl">GRAVITY WELLS</div></div>
    <div><div class="metric-val">12</div><div class="metric-lbl">LIVE INSTRUMENTS</div></div>
    <div><div class="metric-val">2</div><div class="metric-lbl">SPIRAL ARMS</div></div>
    <div><div class="metric-val">$0</div><div class="metric-lbl">EXTERNAL INFERENCE</div></div>
  </section>

  <figure class="atlas-radar" style="margin-left:0;margin-right:0;">
    ${atlasRadar}
    <figcaption class="meta" style="margin:8px 0 0;">Click any constellation node to jump straight to that well's standalone SSR instrument.</figcaption>
  </figure>

  <div class="grid">
    ${manifestItems.map((m) => {
      const isPort = m.arm.includes('Port');
      return `
      <article class="item ${isPort ? 'port' : 'starboard'}">
        <div>
          <div class="meta" style="margin-bottom:6px;color:${isPort ? '#7CF2DF' : '#FAD685'};">/wells/${esc(m.id)} &middot; ${esc(m.arm)}</div>
          <h2 style="font-size:1.18rem;line-height:1.28;margin-bottom:8px;"><a href="${esc(m.id)}/" style="text-decoration:none;color:var(--ink);">${esc(m.title)}</a></h2>
          <p style="font-size:13.5px;color:var(--ink2);margin:0 0 16px;">${esc(m.summary)}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a class="btn" href="${esc(m.id)}/">Open Instrument</a>
          <a class="btn btn-teal" href="../?well=${esc(m.id)}">Dock in 3D</a>
        </div>
      </article>`;
    }).join('')}
  </div>
</main>
</body>
</html>`;
fs.writeFileSync(path.join(wellsDir, 'index.html'), dirHtml, 'utf8');

const urls = [
  `${ORIGIN}/`,
  `${ORIGIN}/wells/`,
  `${ORIGIN}/security/`,
  ...manifestItems.map((m) => m.url)
];
fs.writeFileSync(path.join(siteDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`, 'utf8');

fs.writeFileSync(path.join(siteDir, 'llms.txt'), `# jamestrichmond.com (Cloud of Electrons Observatory V2)

> Personal interactive WebGL2/WebGPU observatory and engineering showcase by James Richmond.
> Every gravity well provides both a live browser plugin and a zero-JS static SSR mirror.

## Primary Endpoints
- Home (3D Observatory): ${ORIGIN}/
- Astronomical Atlas (All 19 Wells): ${ORIGIN}/wells/
- Security Page: ${ORIGIN}/security/
- Public JSON / MCP Manifest: ${ORIGIN}/api/observatory.json
- XML Sitemap: ${ORIGIN}/sitemap.xml

## Gravity Wells
${manifestItems.map((m) => `- [${m.title}](${m.url}) (${m.arm}): ${m.summary}`).join('\n')}
`, 'utf8');

fs.writeFileSync(path.join(apiDir, 'observatory.json'), JSON.stringify({
  schemaVersion: '2.0.0',
  site: ORIGIN,
  name: 'Cloud of Electrons Observatory V2',
  author: 'James Richmond',
  wellCount: manifestItems.length,
  aliases: WELL_ALIASES,
  wells: manifestItems
}, null, 2) + '\n', 'utf8');

console.log(`V2 Atlas built: ${manifestItems.length} well SSR mirrors + SVG spiral-arm atlas + sitemap.xml + llms.txt + api/observatory.json`);
