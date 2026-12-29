#!/usr/bin/env node
// Generates Dual-Surface Static SSR Mirrors (/wells/, /wells/<slug>/, /wells/perception/),
// sitemap.xml, llms.txt, and /api/observatory.json from site/regions.json + site/wells-plugins/registry.js

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WELL_PLUGINS, WELL_ALIASES } from '../site/wells-plugins/registry.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const siteDir = path.join(root, 'site');
const wellsDir = path.join(siteDir, 'wells');
const apiDir = path.join(siteDir, 'api');

fs.mkdirSync(wellsDir, { recursive: true });
fs.mkdirSync(apiDir, { recursive: true });

const regions = JSON.parse(fs.readFileSync(path.join(siteDir, 'regions.json'), 'utf8'));
const ORIGIN = 'https://jamestrichmond.com';

const SHARED_CSS = `
:root{--bg:#080C14;--band:#0E1522;--ink:#F2ECE1;--ink2:#D4CEC2;--mute:#A4AEBC;--gold:#FAD685;--teal:#7CF2DF;--hair:rgba(242,236,225,0.16)}
*{box-sizing:border-box}
body{margin:0;padding:48px clamp(20px,8vw,96px) 84px;background:var(--bg);color:var(--ink);font:16.5px/1.68 Inter,-apple-system,sans-serif}
a{color:var(--teal);text-underline-offset:3px}
h1,h2,h3{font-family:'Space Grotesk',Inter,sans-serif;color:var(--ink);margin:0 0 12px}
h1{font-size:clamp(2rem,4vw,3rem);line-height:1.12;color:var(--gold)}
.meta{font-family:'JetBrains Mono',monospace;font-size:12.5px;color:var(--mute);margin-bottom:24px}
.nav{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:32px;padding-bottom:14px;border-bottom:1px solid var(--hair);font-size:14px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:18px;margin-top:24px}
.item{border-top:1px solid var(--hair);padding:14px 0}
.btn{display:inline-block;padding:8px 14px;border:1px solid rgba(250,214,133,.45);border-radius:6px;color:var(--gold);text-decoration:none;background:rgba(250,214,133,.1);font-size:13.5px}
.btn:hover{background:rgba(250,214,133,.22);color:var(--ink)}
.coe-plugin-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px}
.coe-panel{border:1px solid var(--hair);border-radius:8px;padding:16px;background:var(--band)}
.coe-panel h3{color:var(--gold);font-size:16px}
.coe-sub{color:var(--ink2);font-size:13.5px;margin:0 0 12px}
.coe-mono{font-family:'JetBrains Mono',monospace}
.coe-kv{display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid rgba(242,236,225,.1);font-size:13px}
.coe-act{background:rgba(250,214,133,.12);border:1px solid rgba(250,214,133,.4);color:var(--gold);padding:6px 11px;border-radius:6px;font-size:12.5px;cursor:pointer}
.coe-input{background:#05070D;color:var(--ink);border:1px solid rgba(242,236,225,.25);border-radius:6px;padding:7px 10px;font-size:13px;width:100%}
`;

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const manifestItems = [];

for (const region of regions) {
  const slug = region.id;
  const plugin = WELL_PLUGINS[slug];
  if (!plugin) {
    throw new Error(`Missing plugin registration in registry.js for region: ${slug}`);
  }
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
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>${SHARED_CSS}</style>
</head>
<body>
<nav class="nav" aria-label="Observatory navigation">
  <a href="../../">3D Cloud of Electrons</a>
  <a href="../">All 19 Wells</a>
  <a href="../../?well=${esc(slug)}">Launch Inside 3D Observatory</a>
  <a href="../../api/observatory.json">JSON / MCP Manifest</a>
</nav>
<main>
  <h1>${esc(plugin.title)}</h1>
  <div class="meta">Gravity Well: /wells/${esc(slug)} &middot; Spiral Arm: ${esc(plugin.arm)} &middot; WCAG 2.2 AAA Static Mirror + Progressive Hydration</div>
  <p style="max-width:68ch;color:var(--ink2);">${esc(desc)}</p>
  <p style="max-width:68ch;color:var(--mute);font-size:14.5px;">${esc(typeof prose === 'string' ? prose.slice(0, 420) : desc)}</p>
  <div id="well-live-root" style="margin-top:28px;"></div>
  <noscript><p class="meta">JavaScript is disabled. You are viewing the zero-JS semantic HTML mirror of /wells/${esc(slug)}.</p></noscript>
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
}

// Create canonical alias page /wells/perception/ -> /wells/lordai/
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
<body style="background:#080C14;color:#F2ECE1;font-family:sans-serif;padding:40px;">
<p>Redirecting to <a href="${targetUrl}" style="color:#7CF2DF;">/wells/${target}/</a>...</p>
</body>
</html>`, 'utf8');
}

// Directory page /wells/index.html
const dirHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Observatory Directory (19 Gravity Wells) | jamestrichmond.com</title>
<meta name="description" content="Crawlable directory of all 19 interactive gravity wells and standalone micro-applications on jamestrichmond.com.">
<link rel="canonical" href="${ORIGIN}/wells/">
<meta property="og:title" content="Observatory Directory (19 Gravity Wells) | jamestrichmond.com">
<meta property="og:description" content="Crawlable directory of all 19 interactive gravity wells and standalone micro-applications on jamestrichmond.com.">
<style>${SHARED_CSS}</style>
</head>
<body>
<nav class="nav" aria-label="Observatory navigation">
  <a href="../">3D Cloud of Electrons</a>
  <a href="../llms.txt">llms.txt</a>
  <a href="../api/observatory.json">JSON / MCP Manifest</a>
  <a href="../sitemap.xml">sitemap.xml</a>
</nav>
<main>
  <h1>Observatory Directory (19 Gravity Wells)</h1>
  <div class="meta">Dual-Surface Static SSR Mirror &middot; Starboard Perseus &amp; Port Orion Spiral Arms</div>
  <div class="grid">
    ${manifestItems.map((m) => `
      <article class="item">
        <div class="meta" style="margin-bottom:4px;">/wells/${esc(m.id)} &middot; ${esc(m.arm)}</div>
        <h2 style="font-size:1.15rem;"><a href="${esc(m.id)}/">${esc(m.title)}</a></h2>
        <p style="font-size:13.5px;color:var(--ink2);margin:0 0 12px;">${esc(m.summary)}</p>
        <a class="btn" href="../?well=${esc(m.id)}">Dock in 3D</a>
      </article>
    `).join('')}
  </div>
</main>
</body>
</html>`;
fs.writeFileSync(path.join(wellsDir, 'index.html'), dirHtml, 'utf8');

// sitemap.xml
const urls = [
  `${ORIGIN}/`,
  `${ORIGIN}/wells/`,
  `${ORIGIN}/security/`,
  ...manifestItems.map((m) => m.url)
];
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(siteDir, 'sitemap.xml'), sitemapXml, 'utf8');

// llms.txt
const llmsTxt = `# jamestrichmond.com (Cloud of Electrons Observatory)

> Personal interactive WebGL2/WebGPU observatory and engineering showcase by James Richmond.
> Every gravity well provides both a live browser plugin and a zero-JS static SSR mirror.

## Primary Endpoints
- Home (3D Observatory): ${ORIGIN}/
- Directory (All 19 Wells): ${ORIGIN}/wells/
- Security Page: ${ORIGIN}/security/
- Public JSON / MCP Manifest: ${ORIGIN}/api/observatory.json
- XML Sitemap: ${ORIGIN}/sitemap.xml

## Gravity Wells
${manifestItems.map((m) => `- [${m.title}](${m.url}) (${m.arm}): ${m.summary}`).join('\n')}
`;
fs.writeFileSync(path.join(siteDir, 'llms.txt'), llmsTxt, 'utf8');

// api/observatory.json
const observatoryJson = {
  schemaVersion: '1.0.0',
  site: ORIGIN,
  name: 'Cloud of Electrons Observatory',
  author: 'James Richmond',
  wellCount: manifestItems.length,
  aliases: WELL_ALIASES,
  wells: manifestItems
};
fs.writeFileSync(path.join(apiDir, 'observatory.json'), JSON.stringify(observatoryJson, null, 2) + '\n', 'utf8');

console.log(`Generated ${manifestItems.length} well SSR mirrors + directory + sitemap.xml + llms.txt + api/observatory.json`);
