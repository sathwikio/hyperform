#!/usr/bin/env node
/* ============================================================================
   HYPERFORM benchmark
   ----------------------------------------------------------------------------
   A scripted 20 s session with audio, camera flings, form changes, hyperjumps
   and a mute toggle — measured frame-by-frame from requestAnimationFrame.

   Usage:
     npm i playwright-core          (once)
     node bench/benchmark.mjs               # headless, stable virtual 60 Hz
     node bench/benchmark.mjs --headed      # real compositor + display link
     node bench/benchmark.mjs --json        # machine-readable output
     CHROME_PATH=/path/to/chrome node bench/benchmark.mjs

   Metrics:
     avg FPS      frames / elapsed time
     1% low       average FPS of the slowest 1% of frames  (gate: >= 54)
     0.1% low     average FPS of the slowest 0.1% of frames
     p99 / max    frame-time percentiles (rAF timestamp deltas, ms)
     spikes       frames over 20 / 25 / 33 ms
     longtasks    main-thread tasks > 50 ms (PerformanceObserver)
     audio nodes  Web Audio nodes created during the session (pooled voices => ~0)
     raf cost     JS time spent inside the app's rAF callback per frame
   ========================================================================== */
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const opt = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };

const HEADED = has('--headed');
const JSON_OUT = has('--json');
const CONTROL = has('--control');       // blank-page control: measures the environment's own frame jitter floor
const MS = parseInt(opt('--ms', '20000'), 10);
const TARGET_URL = opt('--url', 'file://' + new URL('../index.html', import.meta.url).pathname);
const GATE = parseFloat(opt('--gate', '54'));

const INSTRUMENT = () => {
  const P = window.__prof = { raf: [], audio: { n: 0 }, longtasks: [], resizes: 0 };
  const origRaf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => origRaf((t) => {
    const a = performance.now();
    cb(t);
    const b = performance.now();
    P.raf.push({ t, gap: 0, cost: b - a });
  });
  const proto = (window.AudioContext || window.webkitAudioContext).prototype;
  for (const name of ['createPanner','createOscillator','createGain','createBiquadFilter','createBufferSource','createDelay','createDynamicsCompressor','createAnalyser','createBuffer']){
    const orig = proto[name]; if (!orig) continue;
    proto[name] = function (...a) { P.audio.n++; return orig.apply(this, a); };
  }
  const desc = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width');
  Object.defineProperty(HTMLCanvasElement.prototype, 'width', {
    get(){ return desc.get.call(this); },
    set(v){ const old = desc.get.call(this); desc.set.call(this, v); if (old !== v && window.__sampling) P.resizes++; },
  });
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) P.longtasks.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] }); } catch (_) {}
};

function quantile(sorted, p){ return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]; }

function summarize(gaps, extra){
  const d = [...gaps].sort((a, b) => a - b);
  const mean = d.reduce((a, b) => a + b, 0) / d.length;
  const avgOfWorst = (frac) => { const k = Math.max(1, Math.ceil(d.length * frac)); const w = d.slice(-k); return 1000 / (w.reduce((a, b) => a + b, 0) / k); };
  return {
    frames: d.length,
    durationMs: Math.round(d.reduce((a, b) => a + b, 0)),
    avgFps: +(1000 / mean).toFixed(1),
    low1Fps: +avgOfWorst(0.01).toFixed(1),
    low01Fps: +avgOfWorst(0.001).toFixed(1),
    p50ms: +quantile(d, 0.5).toFixed(2),
    p95ms: +quantile(d, 0.95).toFixed(2),
    p99ms: +quantile(d, 0.99).toFixed(2),
    maxMs: +d[d.length - 1].toFixed(2),
    spikes20: d.filter((v) => v > 20).length,
    spikes25: d.filter((v) => v > 25).length,
    spikes33: d.filter((v) => v > 33.5).length,
    ...extra,
  };
}

async function launch(){
  const common = { headless: !HEADED, args: ['--use-angle=metal', '--enable-gpu', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--window-size=1440,900', '--window-position=30,30', '--enable-precise-memory-info'] };
  if (process.env.CHROME_PATH) return chromium.launch({ executablePath: process.env.CHROME_PATH, ...common });
  try { return await chromium.launch({ channel: 'chrome', ...common }); }
  catch (_) { return chromium.launch(common); }
}

const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.addInitScript(INSTRUMENT);
if (CONTROL){
  // empty page with a bare rAF loop — whatever it measures is the display/browser floor
  await page.setContent('<body style="margin:0;background:#111"></body>');
  await page.evaluate(INSTRUMENT);
  await page.evaluate(() => { (function f(){ requestAnimationFrame(f); })(); });
  if (HEADED) await page.bringToFront();
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    window.__sampling = true; window.__heap = [];
    window.__heapTimer = setInterval(() => { if (performance.memory) window.__heap.push(Math.round(performance.memory.usedJSHeapSize / 1024)); }, 250);
    window.__prof.raf = []; window.__prof.longtasks = [];
  });
  await page.waitForTimeout(MS);
  const rawC = await page.evaluate(() => {
    const P = window.__prof; const out = [];
    for (let i = 1; i < P.raf.length; i++) out.push(P.raf[i].t - P.raf[i - 1].t);
    return { gaps: out, longtasks: P.longtasks };
  });
  await browser.close();
  const resC = summarize(rawC.gaps, { mode: 'control (blank page, ' + (HEADED ? 'headed' : 'headless') + ')' });
  if (JSON_OUT) console.log(JSON.stringify(resC, null, 2));
  else {
    console.log(`\nHYPERFORM benchmark — ${resC.mode}, ${resC.durationMs} ms, ${resC.frames} frames`);
    console.log(`  avg FPS      ${resC.avgFps}`);
    console.log(`  1% low       ${resC.low1Fps} FPS`);
    console.log(`  frame time   p50 ${resC.p50ms} ms · p95 ${resC.p95ms} ms · p99 ${resC.p99ms} ms · max ${resC.maxMs} ms`);
    console.log(`  spikes       >20 ms: ${resC.spikes20} · >25 ms: ${resC.spikes25} · >33 ms: ${resC.spikes33}`);
  }
  process.exit(0);
}
await page.goto(TARGET_URL, { waitUntil: 'load' });
if (HEADED) await page.bringToFront();
await page.waitForTimeout(1700);                 // calibration probe + audio graph pre-warm

const audioBefore = await page.evaluate(() => window.__prof.audio.n);
const heap = [];
await page.evaluate(() => {
  window.__sampling = true;
  window.__heap = [];
  window.__heapTimer = setInterval(() => { if (performance.memory) window.__heap.push(Math.round(performance.memory.usedJSHeapSize / 1024)); }, 250);
  window.__prof.raf = []; window.__prof.longtasks = []; window.__prof.resizes = 0; window.__prof.audio.n = 0;
});

// the session starts with the Enter click, so audio start-up is inside the measurement
const t0 = Date.now();
await page.click('#enter');
const schedule = [
  [1300, async () => { await page.mouse.move(480, 450); await page.mouse.down(); for (let i = 1; i <= 24; i++){ await page.mouse.move(480 + i * 15, 450 - i); await page.waitForTimeout(12); } await page.mouse.up(); }],
  [3200, async () => { await page.keyboard.press('2'); }],
  [5800, async () => { await page.keyboard.press('3'); }],
  [8400, async () => { await page.keyboard.press('Space'); }],
  [11400, async () => { await page.keyboard.press('1'); }],
  [13400, async () => { await page.keyboard.press('Space'); }],
  [16200, async () => { await page.keyboard.press('m'); await page.waitForTimeout(400); await page.keyboard.press('m'); }],
];
for (const [at, fn] of schedule){
  const w = at - (Date.now() - t0);
  if (w > 0) await page.waitForTimeout(w);
  await fn();
}
const rest = MS - (Date.now() - t0);
if (rest > 0) await page.waitForTimeout(rest);

const raw = await page.evaluate(() => {
  window.__sampling = false;
  clearInterval(window.__heapTimer);
  const P = window.__prof;
  const out = [];
  for (let i = 1; i < P.raf.length; i++) out.push(P.raf[i].t - P.raf[i - 1].t);
  const costs = P.raf.slice(1).map((r) => r.cost).sort((a, b) => a - b);
  const q = (p) => costs[Math.min(costs.length - 1, Math.floor(p * costs.length))];
  return {
    gaps: out, longtasks: P.longtasks, audioNodes: P.audio.n, resizes: P.resizes, heap: window.__heap,
    rafCost: { p50: +q(0.5).toFixed(2), p99: +q(0.99).toFixed(2), max: +costs[costs.length - 1].toFixed(2) },
    state: (() => { const h = window.__hyperform; return { tier: h.tier, q: +h.q.toFixed(2), scale: +h.scale.toFixed(3), measuredHz: h.measuredHz, forcedHz: h.forcedHz, target: h.target }; })(),
  };
});
await browser.close();

const gcDrops = raw.heap.reduce((n, v, i) => n + (i && v < raw.heap[i - 1] - 64 ? 1 : 0), 0);
const result = summarize(raw.gaps, {
  mode: HEADED ? 'headed' : 'headless',
  longtasks: raw.longtasks.length,
  longestTaskMs: raw.longtasks.length ? Math.max(...raw.longtasks) : 0,
  audioNodesCreated: raw.audioNodes,
  audioNodesBeforeEnter: audioBefore,
  canvasResizes: raw.resizes,
  rafCostMs: raw.rafCost,
  gcDrops,
  state: raw.state,
});

if (JSON_OUT){
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`\nHYPERFORM benchmark — ${result.mode}, ${result.durationMs} ms, ${result.frames} frames`);
  console.log(`  avg FPS      ${result.avgFps}`);
  console.log(`  1% low       ${result.low1Fps} FPS   ${result.low1Fps >= GATE ? 'PASS' : 'FAIL'} (gate ${GATE})`);
  console.log(`  0.1% low     ${result.low01Fps} FPS`);
  console.log(`  frame time   p50 ${result.p50ms} ms · p95 ${result.p95ms} ms · p99 ${result.p99ms} ms · max ${result.maxMs} ms`);
  console.log(`  spikes       >20 ms: ${result.spikes20} · >25 ms: ${result.spikes25} · >33 ms: ${result.spikes33}`);
  console.log(`  main thread  long tasks: ${result.longtasks}${result.longtasks ? ` (longest ${result.longestTaskMs} ms)` : ''} · rAF callback p99 ${result.rafCostMs.p99} ms / max ${result.rafCostMs.max} ms`);
  console.log(`  audio        nodes created during session: ${result.audioNodesCreated} (before Enter: ${result.audioNodesBeforeEnter})`);
  console.log(`  memory       GC drops: ${result.gcDrops} · canvas resizes: ${result.canvasResizes}`);
  console.log(`  state        ${JSON.stringify(result.state)}`);
}
if (errors.length){ console.error('page errors:', errors.slice(0, 3).join(' | ')); process.exitCode = 2; }
else process.exitCode = result.low1Fps >= GATE ? 0 : 1;
