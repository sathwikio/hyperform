<h1 align="center">HYPERFORM</h1>

<p align="center">
  <b>A fractal that scores its own soundtrack, then reacts to every note.</b><br>
  One HTML file. Zero dependencies. No meshes, no samples, no build step. 60 FPS.
</p>

<p align="center">
  <a href="https://hyperform-five.vercel.app"><img alt="Live demo" src="https://img.shields.io/badge/LIVE_DEMO-PLAY_NOW-ff6a3d?style=for-the-badge&labelColor=0b0a10"></a>
  <img alt="One file, 70 KB" src="https://img.shields.io/badge/ONE_FILE-70_KB-ffb03d?style=for-the-badge&labelColor=0b0a10">
  <img alt="Zero dependencies" src="https://img.shields.io/badge/DEPENDENCIES-0-4dd6ff?style=for-the-badge&labelColor=0b0a10">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/LICENSE-MIT-3ddc84?style=for-the-badge&labelColor=0b0a10"></a>
</p>

<p align="center">
  <a href="https://hyperform-five.vercel.app"><img src="assets/demo.webp" width="860" alt="HYPERFORM live demo: EMBER, ABYSS, ACID and a hyperjump"></a>
</p>

<p align="center"><sub><b>Sound on.</b> It's half the trick — headphones make the 3D mix obvious. Click the clip to play it live.</sub></p>

## What am I looking at?

A raymarched Mandelbulb floating in a small universe, scored by a generative synth running in the same tab.

The synth's output feeds straight back into the shader. The bassline reshapes the fractal's exponent, kicks send shockwaves through the ring around it, and every pluck is a sound placed at a real point in 3D space. Orbit the camera and the band stays where it is.

No geometry. No textures. No audio files. One fullscreen triangle, one fragment shader, one Web Audio graph.

## The loop

- **Bass → shape.** The sub-bass band drives the Mandelbulb exponent. The form breathes with the bassline.
- **Kick → light + physics.** Every kick flashes the core, ripples the orbital ring, nudges the camera and puffs the dust.
- **Mids / highs → surface.** Mids swell the rim light. Highs sparkle through the floating dust.
- **You → the mix.** Plucks and hats are HRTF-panned around the fractal and the listener rides your camera. Drag to orbit and they sweep across your head.

## Three worlds, one shader

| EMBER | ABYSS | ACID |
| :---: | :---: | :---: |
| ![EMBER](assets/ember.jpg) | ![ABYSS](assets/abyss.jpg) | ![ACID](assets/acid.jpg) |
| golden power-8 bulb | folded blue | cubic lime chaos |

## Hyperjump

Press `Space` or double-click. The camera dives, the whole world speeds up, the ring and shards smear past the lens, and a rising whoosh lands on a sub drop.

<p align="center"><img src="assets/warp.jpg" width="860" alt="HYPERFORM hyperjump"></p>

## Try it

**Live → [hyperform-five.vercel.app](https://hyperform-five.vercel.app)** — hit **Enter**, turn it up.

On a phone: drag to orbit, pinch to zoom, double-tap to hyperjump. It picks its own quality tier from the device and screen, swaps the keyboard hints for gesture hints, and ships a web manifest + icons so **Add to Home Screen** runs it fullscreen like an app.

Locally there is nothing to install:

```bash
git clone https://github.com/sathwikio/hyperform.git
open hyperform/index.html
```

Ship your own copy:

```bash
npx vercel --prod
```

## Controls

| Input | Action |
| :-- | :-- |
| **Drag** / one-finger flick | Orbit — coasts to a stop, banks into turns |
| **Scroll** / pinch | Zoom |
| **Space** / double-click / double-tap | Hyperjump |
| **1** **2** **3** | EMBER · ABYSS · ACID |
| **M** | Mute |
| **H** | Hide HUD |
| **F** | Fullscreen |
| **R** | Reset view |

URL flags: `?auto=1` skips the intro and runs silent · `?time=12` offsets the world clock · `?hz=120` forces a refresh target (the HUD keeps the **measured** display rate and the **forced** target as separate chips, e.g. `60 FPS · 60 HZ · FORCED 120`).

## Under the hood

The whole app is inlined in `index.html` — no frameworks, no textures, no samples, no network requests. (The manifest and home-screen icons are optional extras for installing it as an app.)

**The world** — a single `gl.drawArrays` per frame, all analytic.
- Mandelbulb distance estimator: 7 folds, 108 march steps, 4-tap tetrahedral normals, 34-step soft shadows, 5-tap ambient occlusion
- Depth-tested around the fractal: tilted particle ring, 7 orbiting shards, a 17-step dust field, arena floor, gas giant + moon, 3-layer starfield, nebula band
- Orbit-trap palettes, filmic tone map, vignette, grain

**The band** — Web Audio only. 92 BPM, Dm7 → B♭maj7 → Fmaj7 → Cmaj7.
- Detuned saw pads, sine sub bass, triangle/saw plucks, synthesized kick, noise clap and hats
- Tempo-synced feedback delay, bus compressor, a slow breathing "space wind" bed
- HRTF-panned plucks, hats and clap with the `AudioListener` locked to the orbit camera
- **Pre-warmed and pooled**: the whole graph is built once while the context is suspended during the intro, and every voice is a persistent node set that gets re-triggered. Pressing Enter only resumes the context (no 130 ms `AudioContext` construction on a rendered frame), and playing a note creates zero nodes — the benchmark counts ~10 nodes per 20 s session instead of ~1,170
- The kick pulse on screen is read back from the audio clock, not from `setTimeout`

**The glue** — a 1024-point FFT gives bass, mid and high; a kick envelope is scheduled off the drum machine. Those four numbers come back as shape, light, sparks and camera shake. The per-frame loop is scalar and allocation-free, so it never feeds the garbage collector.

**The frame budget** — auto-detects the device on load and picks a tier: desktop ~1.15 MP at full shader detail, touch ~0.8 MP with lighter march/shadow/dust loops, low-memory phones ~0.48 MP lighter still.

**Adaptive refresh rate** — on load (and again on tab wake or fullscreen) the renderer pauses for ~0.5 s and samples `requestAnimationFrame` intervals to measure the real display refresh, snapped to a common rate and aimed at **60, 90 or 120 FPS**. A faster target starts with a smaller pixel budget; a controller then watches the actual frame cadence in 0.5 s windows:
- too slow → trims render scale (down to a soft floor), then shader detail (`uQ` 1.0 → 0.55), then render scale again
- if the target still can't be held at minimum quality, it steps the cadence down (120 → 90 → 60) and restores quality
- sustained headroom → walks the ladder back up (detail first, then pixels)
- a step-up that fails within 6 s doubles the wait before the next attempt, so borderline GPUs settle instead of oscillating

The HUD reads `FPS · measured display Hz · render scale`, and adds a separate `FORCED n` (or `TGT n`) chip only when the target differs from the measured rate. Measured 60 FPS at 94–98% on an Apple M5 MacBook Air at 1440×900, 74% at 1920×1080@2×, and 60 FPS on 320–390 px phone viewports, landscape included; 90/120 Hz paths verified with forced refresh targets (`?hz=120`).

## Benchmarks

A scripted 20 s session — Enter (audio start), camera fling, three form changes, two hyperjumps, a mute toggle — measured frame-by-frame from `requestAnimationFrame`:

```bash
npm i playwright-core --no-save
node bench/benchmark.mjs              # headless: stable virtual 60 Hz, the pass/fail gate
node bench/benchmark.mjs --headed     # real compositor + display link
node bench/benchmark.mjs --control    # blank page: the machine's own frame-jitter floor
```

`1% low` = average FPS of the slowest 1% of frames. Same machine (Apple M5, 1440×900, Chrome, Metal), before → after the frame-spike work:

| | before | after |
| :-- | --: | --: |
| **1% low — headless (gate ≥ 54)** | 37.7 | **59.5** |
| **1% low — headed (real display link)** | 35.5 | **53.7** |
| 0.1% low — headless | 13.3 | 59.5 |
| worst frame — headless | 133.3 ms | 16.8 ms |
| worst frame — headed | 133.3 ms | 18.7 ms |
| frames > 20 ms / 33 ms | 1 / 1 | 0 / 0 |
| main-thread long tasks | 1 (128 ms) | 0 |
| audio nodes created during session | 1,168 | 10 (two whooshes) |
| blank-page control, headless / headed | 59.5 / 53.5 | 59.5 / 53.5 |

What the investigation found:
- **The spike was `new AudioContext()` on the Enter click** — 128 ms on the main thread, a 133 ms frame. Pre-warming the suspended graph during the intro probe removed it; Enter now costs one `resume()`.
- **Node churn** (≈1,170 Web Audio nodes per session: oscillators, gains, filters and HRTF panners) was replaced with pooled voices, and the `setTimeout` kick callbacks with audio-clock reads.
- **In headed Chrome the remaining tail is the display link, not the app**: a blank page scores 53.5 (p99 gap 18.7 ms) and the app scores 53.7 (p99 18.5 ms) — `requestAnimationFrame` timestamps on this Mac jitter ±2 ms around 16.7 ms regardless of load (a 0.26 MP render has the same histogram as 1.15 MP). That's why the deterministic gate is the headless run, where the virtual 60 Hz clock gives the app the full 59.5 ceiling.

## License

MIT — do whatever you want with it. A link back is nice.
