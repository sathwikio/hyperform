<h1 align="center">HYPERFORM</h1>

<p align="center">
  <b>A fractal that scores its own soundtrack, then reacts to every note.</b><br>
  One HTML file. Zero dependencies. No meshes, no samples, no build step. 60 FPS.
</p>

<p align="center">
  <a href="https://hyperform-five.vercel.app"><img alt="Live demo" src="https://img.shields.io/badge/LIVE_DEMO-PLAY_NOW-ff6a3d?style=for-the-badge&labelColor=0b0a10"></a>
  <img alt="One file, 64 KB" src="https://img.shields.io/badge/ONE_FILE-64_KB-ffb03d?style=for-the-badge&labelColor=0b0a10">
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

URL flags: `?auto=1` skips the intro and runs silent · `?time=12` offsets the world clock · `?hz=120` forces a refresh target instead of measuring it.

## Under the hood

The whole app is inlined in `index.html` — no frameworks, no textures, no samples, no network requests. (The manifest and home-screen icons are optional extras for installing it as an app.)

**The world** — a single `gl.drawArrays` per frame, all analytic.
- Mandelbulb distance estimator: 7 folds, 108 march steps, 4-tap tetrahedral normals, 34-step soft shadows, 5-tap ambient occlusion
- Depth-tested around the fractal: tilted particle ring, 7 orbiting shards, a 17-step dust field, arena floor, gas giant + moon, 3-layer starfield, nebula band
- Orbit-trap palettes, filmic tone map, vignette, grain

**The band** — Web Audio only. 92 BPM, Dm7 → B♭maj7 → Fmaj7 → Cmaj7.
- Detuned saw pads, sine sub bass, triangle/saw plucks, synthesized kick, noise clap and hats
- Tempo-synced feedback delay, bus compressor, a slow breathing "space wind" bed
- An HRTF `PannerNode` per pluck and hat, with the `AudioListener` locked to the orbit camera

**The glue** — a 1024-point FFT gives bass, mid and high; a kick envelope is scheduled off the drum machine. Those four numbers come back as shape, light, sparks and camera shake.

**The frame budget** — auto-detects the device on load and picks a tier: desktop ~1.15 MP at full shader detail, touch ~0.8 MP with lighter march/shadow/dust loops, low-memory phones ~0.48 MP lighter still.

**Adaptive refresh rate** — on load (and again on tab wake or fullscreen) the renderer pauses for ~0.5 s and samples `requestAnimationFrame` intervals to measure the real display refresh, snapped to a common rate and aimed at **60, 90 or 120 FPS**. A faster target starts with a smaller pixel budget; a controller then watches the actual frame cadence in 0.5 s windows:
- too slow → trims render scale (down to a soft floor), then shader detail (`uQ` 1.0 → 0.55), then render scale again
- if the target still can't be held at minimum quality, it steps the cadence down (120 → 90 → 60) and restores quality
- sustained headroom → walks the ladder back up (detail first, then pixels)
- a step-up that fails within 6 s doubles the wait before the next attempt, so borderline GPUs settle instead of oscillating

The HUD shows the measured display rate next to FPS and render scale. Measured 60 FPS at 94–98% on an Apple M5 MacBook Air at 1440×900, 74% at 1920×1080@2×, and 60 FPS on 320–390 px phone viewports, landscape included; 90/120 Hz paths verified with forced refresh targets (`?hz=120`).

## License

MIT — do whatever you want with it. A link back is nice.
