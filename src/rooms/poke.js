// Poke wing: Fidget Lab (bubble wrap, gravity sprayer, flingers) and The Zoom.
import { scaleView, SCALE_N } from "./scale.js";
import { animate } from "motion";
import * as S from "../store.js";
import { $, bag, sfx, reduced, watch, PAL, INK } from "../lib.js";

export const fidget = (el) => {
  const b = bag();

  // 1. Bubble wrap
  const wrap = $("#wrap", el), N = 48;
  let n = 0;
  const build = () => {
    wrap.innerHTML = ""; n = 0; $("#popped", el).textContent = 0;
    const wild = Math.random() < 0.35 ? (Math.random() * N) | 0 : -1; // sometimes a sheet hides one, sometimes not
    for (let i = 0; i < N; i++) {
      const x = document.createElement("button");
      if (i === wild) x.dataset.wild = "1";
      x.className = "bub"; x.setAttribute("aria-label", `Bubble ${i + 1}`); x.setAttribute("aria-pressed", "false");
      wrap.append(x);
    }
  };
  const pop = (x) => {
    if (!x || !x.classList.contains("bub") || x.classList.contains("popped")) return;
    x.classList.add("popped"); x.setAttribute("aria-pressed", "true");
    if (!reduced()) animate(x, { scale: [0.6, 1] }, { type: "spring", stiffness: 520, damping: 11 });
    sfx.pop();
    if (x.dataset.wild) { S.award("wild"); sfx.good(); }
    $("#popped", el).textContent = ++n;
    S.drain(0.4); S.award("pop");
    if (n === N) { S.award("wrap"); S.play(); }
  };
  build();
  b.on(wrap, "click", (e) => pop(e.target));
  b.on(wrap, "pointerover", (e) => { if (e.buttons === 1) pop(e.target); });
  b.on($("#rewrap", el), "click", build);

  // 2. Gravity sprayer: pointer sprays confetti, it falls and bounces.
  const cv = $("#paint", el), ctx = cv.getContext("2d");
  let ps = [], raf, spawned = 0;
  const fit = () => { cv.width = cv.clientWidth; cv.height = cv.clientHeight; };
  fit(); b.on(window, "resize", fit);
  b.on(cv, "pointermove", (e) => {
    const r = cv.getBoundingClientRect();
    for (let i = 0; i < 3; i++) ps.push({ x: e.clientX - r.x, y: e.clientY - r.y, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 5, life: 1, s: 3 + Math.random() * 6, c: PAL[(Math.random() * PAL.length) | 0] });
    if (ps.length > 700) ps.splice(0, ps.length - 700);
    if (++spawned % 60 === 0) S.drain(0.5);
  });
  const vis = watch(cv, b);
  const loop = () => {
    if (!vis.on) { raf = requestAnimationFrame(loop); return; } // scrolled away: skip drawing
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const p of ps) {
      p.vy += 0.28; p.x += p.vx; p.y += p.vy; p.life -= 0.004;
      if (p.y > cv.height - p.s) { p.y = cv.height - p.s; p.vy *= -0.62; p.vx *= 0.9; }
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.c; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill(); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ps = ps.filter((p) => p.life > 0);
    raf = requestAnimationFrame(loop);
  };
  loop();
  b.add(() => cancelAnimationFrame(raf));

  // Keyboard-friendly alternative to spraying with the pointer.
  const burst = $("#sp-burst", el);
  if (burst) b.on(burst, "click", () => {
    for (let i = 0; i < 40; i++) ps.push({ x: cv.width / 2, y: cv.height / 3, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 7, life: 1, s: 3 + Math.random() * 6, c: PAL[(Math.random() * PAL.length) | 0] });
    sfx.pop(); S.drain(0.5);
  });

  // 3. Flingers: googly-eyed blobs you can throw. Zero gravity, bouncy walls, blobs bump each other.
  const fc = $("#fling", el), fx = fc.getContext("2d");
  let W = 0, H = 0;
  const fitF = () => { W = fc.width = fc.clientWidth; H = fc.height = fc.clientHeight; };
  fitF(); b.on(window, "resize", fitF);
  const blobs = PAL.map((c, i) => ({ x: W * (0.14 + 0.18 * i), y: H / 2, vx: 0, vy: 0, r: 30 + (i % 3) * 8, c }));
  let drag = null, trail = [], fraf;
  const at = (e) => { const r = fc.getBoundingClientRect(); return { x: e.clientX - r.x, y: e.clientY - r.y, t: performance.now() }; };
  b.on(fc, "pointerdown", (e) => {
    const p = at(e);
    const hit = [...blobs].reverse().find((o) => Math.hypot(o.x - p.x, o.y - p.y) < o.r);
    if (!hit) return;
    fc.setPointerCapture(e.pointerId);
    drag = { o: hit, dx: hit.x - p.x, dy: hit.y - p.y }; hit.vx = hit.vy = 0; trail = [p];
  });
  b.on(fc, "pointermove", (e) => {
    if (!drag) return;
    const p = at(e);
    drag.o.x = p.x + drag.dx; drag.o.y = p.y + drag.dy;
    trail = [...trail, p].slice(-6);
  });
  const release = () => {
    if (!drag) return;
    // Only the last 100 ms counts: holding still before letting go means no throw.
    const now = performance.now(), recent = trail.filter((p) => now - p.t < 100);
    if (recent.length < 2) { drag = null; trail = []; return; }
    const a = recent[0], z = recent[recent.length - 1], dt = Math.max(z.t - a.t, 16);
    // Pixels per 16 ms frame, capped so a wild flick stays on screen.
    const cap = (v) => Math.max(-48, Math.min(48, v));
    drag.o.vx = cap(((z.x - a.x) / dt) * 16); drag.o.vy = cap(((z.y - a.y) / dt) * 16);
    const sp = Math.hypot(drag.o.vx, drag.o.vy);
    if (sp > 4) sfx.fling(sp);
    if (sp > 28) { S.award("fling"); S.drain(1); }
    drag = null; trail = [];
  };
  b.on(fc, "pointerup", release); b.on(fc, "pointercancel", release); b.on(fc, "lostpointercapture", release);
  // Rate-limited impact sounds so a pile-up does not turn into a buzz.
  const quiet = (o) => { const ok = performance.now() - (o.t || 0) > 90; if (ok) o.t = performance.now(); return ok; };
  const thump = (o, v) => { if (Math.abs(v) > 6 && quiet(o)) sfx.bounce(Math.abs(v)); };
  const fvis = watch(fc, b);
  const flingLoop = () => {
    if (!fvis.on) { fraf = requestAnimationFrame(flingLoop); return; }
    for (const o of blobs) {
      if (drag?.o !== o) {
        o.x += o.vx; o.y += o.vy; o.vx *= 0.994; o.vy *= 0.994;
        if (o.x < o.r) { thump(o, o.vx); o.x = o.r; o.vx = Math.abs(o.vx) * 0.88; } if (o.x > W - o.r) { thump(o, o.vx); o.x = W - o.r; o.vx = -Math.abs(o.vx) * 0.88; }
        if (o.y < o.r) { thump(o, o.vy); o.y = o.r; o.vy = Math.abs(o.vy) * 0.88; } if (o.y > H - o.r) { thump(o, o.vy); o.y = H - o.r; o.vy = -Math.abs(o.vy) * 0.88; }
      }
    }
    for (let i = 0; i < blobs.length; i++) for (let j = i + 1; j < blobs.length; j++) {
      const a = blobs[i], c = blobs[j], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || 1, min = a.r + c.r;
      if (d < min) {
        if (Math.hypot(a.vx - c.vx, a.vy - c.vy) > 5 && quiet(a)) sfx.clack();
        const nx = dx / d, ny = dy / d, push = (min - d) / 2;
        a.x -= nx * push; a.y -= ny * push; c.x += nx * push; c.y += ny * push;
        const va = a.vx * nx + a.vy * ny, vc = c.vx * nx + c.vy * ny;
        a.vx += (vc - va) * nx; a.vy += (vc - va) * ny; c.vx += (va - vc) * nx; c.vy += (va - vc) * ny;
      }
    }
    fx.clearRect(0, 0, W, H);
    for (const o of blobs) {
      const sp = Math.hypot(o.vx, o.vy), grabbed = drag?.o === o;
      fx.fillStyle = o.c; fx.strokeStyle = INK; fx.lineWidth = 3;
      fx.beginPath(); fx.ellipse(o.x, o.y, o.r * (1 + Math.min(sp, 20) * 0.006), o.r * (1 - Math.min(sp, 20) * 0.006), Math.atan2(o.vy, o.vx), 0, 7); fx.fill(); fx.stroke();
      // Eyes look where it is heading.
      const lx = sp > 0.5 ? (o.vx / sp) * 3 : 0, ly = sp > 0.5 ? (o.vy / sp) * 3 : 0;
      for (const ex of [-0.32, 0.32]) {
        fx.fillStyle = "#fff"; fx.beginPath(); fx.arc(o.x + ex * o.r, o.y - 0.15 * o.r, o.r * 0.22, 0, 7); fx.fill(); fx.stroke();
        fx.fillStyle = INK; fx.beginPath(); fx.arc(o.x + ex * o.r + lx, o.y - 0.15 * o.r + ly, o.r * 0.09, 0, 7); fx.fill();
      }
      fx.lineWidth = 3; fx.beginPath();
      if (grabbed || sp > 9) fx.arc(o.x, o.y + 0.35 * o.r, o.r * 0.14, 0, 7); else fx.arc(o.x, o.y + 0.2 * o.r, o.r * 0.28, 0.2, Math.PI - 0.2);
      fx.stroke();
    }
    fraf = requestAnimationFrame(flingLoop);
  };
  flingLoop();
  b.add(() => cancelAnimationFrame(fraf));
  const shake = $("#fl-shake", el);
  if (shake) b.on(shake, "click", () => { for (const o of blobs) { o.vx = (Math.random() - 0.5) * 30; o.vy = (Math.random() - 0.5) * 30; } sfx.fling(20); S.drain(0.5); });
  return () => b.end();
};

// The Zoom: concentric rounded squares, endlessly recycled. d = depth in layers (continuous).
export const zoom = (el) => {
  const b = bag();
  const cv = $("#zoom", el), ctx = cv.getContext("2d"), label = $("#z-d", el), autoBtn = $("#z-auto", el), stage = $("#zstage", el);
  // Bigger Fish mode: each creature sits in the mouth of the next one.
  const svg = $("#scale", el), tunBtn = $("#z-m-tun", el), scBtn = $("#z-m-sc", el);
  let mode = "tunnel", sp = 0, travelled = 0;
  const showScale = scaleView(svg, (t) => ($("#z-cap", el).textContent = t));
  const setMode = (m) => {
    mode = m; const sc = m === "scale";
    cv.hidden = sc; svg.toggleAttribute("hidden", !sc); $("#z-s-tun", el).hidden = sc; $("#z-s-sc", el).hidden = !sc; $("#z-note", el).hidden = !sc;
    tunBtn.setAttribute("aria-pressed", !sc); scBtn.setAttribute("aria-pressed", sc);
    tunBtn.classList.toggle("ghost", sc); scBtn.classList.toggle("ghost", !sc); sfx.tap(sc ? 660 : 440);
    if (!sc) fit();
  };
  b.on(tunBtn, "click", () => setMode("tunnel")); b.on(scBtn, "click", () => setMode("scale"));
  let W, H, d = 0, v = 0, auto = !reduced(), raf, last = -1, drained = 0, y0 = null;
  const fit = () => { if (cv.hidden) return; W = cv.width = cv.clientWidth; H = cv.height = cv.clientHeight; };
  fit(); b.on(window, "resize", fit);
  autoBtn.textContent = auto ? "Pause drift" : "Start drift";
  // The drone needs a user gesture before audio can start, so begin it on first interaction (or now if one already happened).
  let hum = navigator.userActivation?.hasBeenActive ? sfx.hum() : null;
  const wake = () => { hum ||= sfx.hum(); };
  ["pointerdown", "wheel", "keydown"].forEach((t) => b.on(stage, t, wake, { passive: true }));
  let saved = false;
  const keep = () => { if (!saved && d >= 3) { saved = true; S.score("zoom", Math.floor(d)); } };
  b.on(window, "pagehide", keep); // closing the tab still records the run
  b.add(() => { hum?.stop(); keep(); });
  b.on(autoBtn, "click", () => { auto = !auto; autoBtn.textContent = auto ? "Pause drift" : "Start drift"; });

  b.on(stage, "wheel", (e) => { e.preventDefault(); v += e.deltaY * 0.0006; }, { passive: false });
  b.on(stage, "pointerdown", (e) => { y0 = e.clientY; stage.setPointerCapture(e.pointerId); stage.style.cursor = "grabbing"; });
  b.on(stage, "pointermove", (e) => { if (y0 === null) return; v -= (e.clientY - y0) * 0.0025; y0 = e.clientY; });
  const up = () => { y0 = null; stage.style.cursor = "grab"; };
  b.on(stage, "pointerup", up); b.on(stage, "pointercancel", up);
  b.on(stage, "keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "w") { v += 0.05; e.preventDefault(); }
    if (e.key === "ArrowDown" || e.key === "s") { v -= 0.05; e.preventDefault(); }
  });

  const zvis = watch(stage, b);
  const draw = () => {
    if (!zvis.on) { raf = requestAnimationFrame(draw); return; }
    if (mode === "scale") { // drift zooms out; scrolling down zooms in
      const dp = (auto ? 0.004 : 0) - v; sp += dp; v *= 0.93; travelled += Math.abs(dp);
      hum?.set(Math.abs(dp) * 3); showScale(sp);
      if (travelled >= SCALE_N) S.award("scaler");
      raf = requestAnimationFrame(draw); return;
    }
    d += (auto ? 0.012 : 0) + v; v *= 0.93;
    hum?.set(Math.abs((auto ? 0.012 : 0) + v));
    const f = d - Math.floor(d), base = Math.max(W, H) * 0.95, abs = Math.floor(d);
    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.lineWidth = 3; ctx.strokeStyle = INK;
    for (let k = 0; k <= 26; k++) { // biggest first, so smaller layers paint on top
      const size = base * Math.pow(0.66, k - f);
      if (size < 3) continue;
      ctx.save(); ctx.rotate(0.22 * (k - f));
      ctx.fillStyle = PAL[(((abs + k) % PAL.length) + PAL.length) % PAL.length];
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-size / 2, -size / 2, size, size, size * 0.2); else ctx.rect(-size / 2, -size / 2, size, size); // older Safari/Firefox lack roundRect
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    const depth = Math.max(0, abs);
    if (depth !== last) { last = depth; label.textContent = depth; if (depth >= 40) S.award("deep"); if (depth >= 100) S.award("bottomless"); if (depth - drained >= 5) { drained = depth; S.drain(0.5); } }
    raf = requestAnimationFrame(draw);
  };
  draw();
  b.add(() => cancelAnimationFrame(raf));
  return () => b.end();
};
