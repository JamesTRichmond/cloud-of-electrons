# Cloud of Electrons

[![CI](https://github.com/JamesTRichmond/cloud-of-electrons/actions/workflows/ci.yml/badge.svg)](https://github.com/JamesTRichmond/cloud-of-electrons/actions/workflows/ci.yml)

A WebGL2 particle field where poems condense out of the swirl one at a time, hold long enough to read, then scatter back. It runs at [jamestrichmond.com](https://jamestrichmond.com).

## What's in it

- **Poem forming.** The browser samples public lines from `site/glyphs/manifest.json` into points and recruits nearby particles. Binary glyph files remain available to older tools.
- **Scale.** Seven cloud layers configure 297,000 particles. All seven are simulated at staggered intervals of one to six frames. The cloud draw submits all 297,000 points. Clipping and opacity determine visibility. Flight uses separate buffers.
- **Open Field panel.** Pick poetry or meditation, choose a poem, set a timer, volume and brown noise. Everything is reachable by keyboard.
- **Guided meditation.** The page plans 5, 10 and 20 minute sessions from `openfield.json`, recorded durations and `pause-map.json`. The four-mode ten-minute graph in `site/meditation/` is a separate experiment tested by `test_meditation_scheduler.js`.
- **A restoration puzzle.** Align the Crown, Heart and Third Eye in Jamestellation, or return home at any time.
- **Sound.** Web Audio forming cues, a brown-noise bed, and voiced passages.

## How it's built

| Area | Choice |
| --- | --- |
| Rendering | Hand-written WebGL2 and GLSL in one static page. No framework, no bundler |
| Modules | The page imports motion, navigation and map gesture helpers. Restoration uses the puzzle controller and event bus |
| Content pipeline | Python tools turn a poems file into glyph data. Only poems marked `public: true` are included, and the full poems file is never committed |
| Portability | `tools/pack_standalone.py` packs the visitor experience and referenced public media into one HTML file that runs from disk |
| Accessibility | `prefers-reduced-motion` is honored, and controls carry ARIA labels and live-region status |
| Verification | Node 22 checks plus Playwright visitor journeys in `tools/journey.py` |

## Run it

Serve `site/` from any static server. It has to be a server, not `file://`:

```sh
python3 -m http.server -d site 8000
```

Then open http://localhost:8000. Shortcuts: add `#poem` to the URL to form a poem right away, or `?poem=<id>` to show one poem's first stanza.

To build the single-file version:

```sh
python3 tools/pack_standalone.py
```

## Travel

Choose **Explore More** on the left. Drag or use arrows to steer, W or X to accelerate, S to reverse, Q and E to strafe, Space to warp and Escape to stop. Double-tap X to toggle warp. On touch, use Fly, Stop and Center. Enter opens the map. Select a star or use Destination and Go. Escape closes the map. Orbit supports dragging, arrow keys, Read story and Break Orbit. Home bypasses restoration.

## Verification

Run the following from the repository root with Node 22. Browser checks require Python Playwright and a running site on port 8000. Set `CHROME` to a local Chromium executable if needed.

```sh
node test_meditation_scheduler.js
node test_jamestellation_puzzle.js
node --test tests/*.mjs
python3 tools/journey.py desktop
python3 tools/journey.py touch
python3 tools/journey.py registry
python3 tools/journey.py field
```

See [journey review](handoffs/FLIGHT_REVIEW.md) for test boundaries and outstanding decisions.

## Deploys

Changes land through pull requests. Nothing reaches jamestrichmond.com without J R's approval.
