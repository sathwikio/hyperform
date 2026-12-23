# HYPERFORM

**A living fractal, sculpted in real time by mathematics — and by the music it makes for itself.**

🎧 **Live:** https://hyperform-five.vercel.app · 💻 **Repo:** https://github.com/sathwikio/hyperform

One file (`index.html`), zero dependencies. Open it in any modern browser (Chrome, Edge, Safari, Firefox) and press **Enter**.

## What's inside

It's not a floating object in a void — it's a place. A small VR-ish world rendered live in a single fragment shader:

- **A raymarched Mandelbulb family** written in raw WebGL2 / GLSL ES 3.00 — distance-estimated orbit traps, tetrahedral normals, soft shadows, ambient occlusion, filmic tone mapping.
- **A whole environment around it**, all depth-tested against the fractal so it reads as one 3D space:
  - a tilted **particle ring** swirling around the form, pulsing outward on every kick
  - seven **glowing shards / tiny moons** on inclined orbits that whoosh past the lens
  - **drifting dust motes** near the camera — the parallax that sells the depth
  - a **glowing arena floor** with concentric rings, a grid and travelling ripples
  - a **gas giant and a moon** hanging in a nebula-banded, multi-layer starfield
- **A camera with presence**: drag to fly around the form, flick and it **coasts to a stop**; it **banks into turns** like a flight cam, breathes with a slight handheld sway, widens its FOV with speed, and gives a tiny shake on each kick.
- **A generative band** built from scratch with WebAudio — four-chord synth pads, sub bass, plucked arpeggios, kick/clap/hats, tempo-synced feedback delay, master compressor and a slow "space wind" ambience.
- **Real 3D (HRTF) audio**: every pluck is placed somewhere on an orbit around the fractal, hats alternate sides, the clap hangs overhead — and the listener rides the camera, so the band stays anchored in the world as you orbit.
- **A feedback loop between sound and world**: bass warps the fractal's exponent (its shape breathes with the bassline), kicks flash the core and shock the ring, mids swell the rim light, highs sparkle through the dust.
- **Three forms**, each with its own geometry, palette and lighting:
  1. `EMBER` — golden power-8 bulb
  2. `ABYSS` — folded blue fractal
  3. `ACID` — swirling cubic lime monster
- **Adaptive resolution** — measures FPS and quietly scales the render surface to hold ~60 FPS. Works on desktop and phones (portrait-aware camera fit, touch drag, flick and pinch zoom).

## Controls

| Input | Action |
| --- | --- |
| Drag / one-finger drag (flick to coast) | Orbit the camera |
| Scroll / pinch | Zoom |
| `Space` or double-click | **Hyperjump** — dive in, the world speeds up, speed streaks, a rising whoosh with a sub drop, then settle back |
| `1` `2` `3` | Switch form (EMBER / ABYSS / ACID) |
| `M` | Mute / unmute the synth |
| `H` | Hide / show the HUD |
| `F` | Fullscreen |
| `R` | Reset the view |

URL flags: `?auto=1` skips the intro and runs silent (nice for screenshots/kiosks); `?time=12` offsets the animation clock.

## Notes

- Audio starts only after you press **Enter** (browsers require a user gesture). Headphones make the 3D mix obvious.
- If WebGL2 is unavailable, the page explains what went wrong instead of failing silently.
- Everything is inlined in `index.html` — no build step, no network requests. Serve it directly or host it anywhere static.

## Dev

Tested with Playwright + Chrome (Metal) at 1440×900, 1920×1080 and 390×844; the dev harness lives outside this folder in `../hyperform-test/`.
