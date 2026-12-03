// Make and Play wings: Doodle Pad, and the Arcade (Simon says, Target dash).
import { animate } from "motion";
import * as S from "../store.js";
import { $, bag, sfx, reduced, shuffle, PAL, INK } from "../lib.js";
import { PROMPTS } from "../data.js";

export const doodle = (el) => {
  const b = bag();
  const cv = $("#pad", el), ctx = cv.getContext("2d");
  cv.width = 900; cv.height = 520; // fixed drawing size; CSS scales it to the panel
  const clear = () => { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, cv.width, cv.height); };
  clear(); ctx.lineCap = ctx.lineJoin = "round";
  let color = INK, drawing = false, last = null, strokes = 0, pi = 0;
  const prompts = shuffle([...PROMPTS]);
  const promptEl = $("#d-prompt", el), size = $("#d-size", el);
  const nextPrompt = () => { promptEl.textContent = `Draw: ${prompts[pi++ % prompts.length]}`; };
  nextPrompt();

  const swatches = $("#d-colors", el);
  [[INK, "Ink"], ["#FF4FA8", "Pink"], ["#2FC4FF", "Blue"], ["#2EE6A0", "Green"], ["#A98BFF", "Purple"], ["#FF7A1A", "Orange"], ["#FFFFFF", "Eraser"]].forEach(([c, name], i) => {
    const x = document.createElement("button");
    x.className = "swatch"; x.style.background = c; x.setAttribute("aria-label", name); x.setAttribute("aria-pressed", i === 0);
    swatches.append(x);
  });
  b.on(swatches, "click", (e) => {
    const x = e.target.closest(".swatch"); if (!x) return;
    color = x.style.background; sfx.tap(600);
    swatches.querySelectorAll(".swatch").forEach((y) => y.setAttribute("aria-pressed", y === x));
  });

  const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) * cv.width) / r.width, y: ((e.clientY - r.top) * cv.height) / r.height }; };
  const stroke = (a, c) => { ctx.strokeStyle = color; ctx.lineWidth = +size.value * (color.startsWith("rgb(255, 255, 255)") || color === "#FFFFFF" ? 2 : 1); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke(); };
  b.on(cv, "pointerdown", (e) => { drawing = true; last = pos(e); cv.setPointerCapture(e.pointerId); strokes++; stroke(last, { x: last.x + 0.01, y: last.y }); });
  b.on(cv, "pointermove", (e) => { if (!drawing) return; const p = pos(e); stroke(last, p); last = p; });
  const up = () => { drawing = false; };
  b.on(cv, "pointerup", up); b.on(cv, "pointercancel", up);

  b.on($("#d-new", el), "click", () => { nextPrompt(); sfx.tap(520); });
  b.on($("#d-clear", el), "click", () => { clear(); strokes = 0; sfx.tap(300); });
  b.on($("#d-save", el), "click", () => {
    cv.toBlob((blob) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "my-doodle.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
  });
  b.on($("#d-done", el), "click", () => {
    if (strokes < 5) { S.toast("Not yet", "Draw a little more first."); sfx.bad(); return; }
    S.award("doodle"); S.play(); sfx.good(); S.drain(2); clear(); strokes = 0; nextPrompt();
  });
  return () => b.end();
};

export const arcade = (el) => {
  const b = bag();
  const timers = new Set();
  const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); return t; };
  b.add(() => { timers.forEach(clearTimeout); timers.clear(); });

  // Simon says: repeat a growing pattern. Score = rounds completed.
  const pads = [...el.querySelectorAll("#simon .pad")], freqs = [330, 415, 494, 587], cols = [PAL[0], PAL[1], PAL[2], PAL[3]];
  pads.forEach((p, i) => (p.style.setProperty("--c", cols[i])));
  const smMsg = $("#sm-msg", el), smGo = $("#sm-go", el);
  let seq = [], pos = 0, accept = false;
  $("#sm-b", el).textContent = S.get().scores.simon?.[0]?.v || 0;
  const names = ["Pink", "Blue", "Green", "Purple"];
  const light = (i, ms = 380) => { pads[i].classList.add("on"); if (!accept) smMsg.textContent = `Watch: ${names[i]}`; sfx.tap(freqs[i]); later(() => pads[i].classList.remove("on"), ms - 80); };
  const playSeq = () => {
    accept = false; smMsg.textContent = "Watch...";
    seq.forEach((n, k) => later(() => light(n), 500 + k * 600));
    later(() => { accept = true; pos = 0; smMsg.textContent = "Your turn."; }, 500 + seq.length * 600);
  };
  const nextRound = () => { seq.push((Math.random() * 4) | 0); $("#sm-r", el).textContent = seq.length; playSeq(); };
  b.on(smGo, "click", () => { seq = []; smGo.disabled = true; smMsg.tabIndex = -1; smMsg.focus({ preventScroll: true }); nextRound(); });
  b.on($("#simon", el), "click", (e) => {
    const p = e.target.closest(".pad"); if (!p || !accept) return;
    const i = pads.indexOf(p);
    light(i, 260);
    if (i !== seq[pos]) {
      accept = false; sfx.bad();
      const done = seq.length - 1;
      smMsg.textContent = `Game over. You completed ${done} ${done === 1 ? "round" : "rounds"}.`;
      if (done >= 1) S.score("simon", done);
      $("#sm-b", el).textContent = S.get().scores.simon?.[0]?.v || 0;
      S.play(); smGo.disabled = false; smGo.textContent = "Again";
      return;
    }
    if (++pos === seq.length) {
      accept = false; S.drain(0.3);
      if (seq.length === 6) S.award("simon6");
      smMsg.textContent = "Nice.";
      later(nextRound, 700);
    }
  });

  // Target dash: twenty seconds, click targets before they shrink away.
  const field = $("#aim", el), aimMsg = $("#aim-msg", el), aimGo = $("#aim-go", el);
  let hits = 0, left = 20, run = false, tick, life, ms = 1100; // ms adapts: faster after hits, easier after misses
  const MIN = 650, MAX = 1500;
  const spawn = () => {
    if (!run) return;
    clearTimeout(life); field.innerHTML = "";
    const t = document.createElement("button");
    t.className = "target"; t.setAttribute("aria-label", "Target");
    t.style.left = 6 + Math.random() * 78 + "%"; t.style.top = 6 + Math.random() * 74 + "%"; t.style.background = PAL[(Math.random() * PAL.length) | 0];
    field.append(t);
    if (!reduced()) animate(t, { scale: [1, 0.6] }, { duration: ms / 1000, ease: "linear" }); // never shrinks below about 38px
    life = later(() => { ms = Math.min(MAX, ms * 1.1); spawn(); }, ms);
  };
  const end = () => {
    run = false; clearInterval(tick); clearTimeout(life); field.innerHTML = "";
    aimMsg.textContent = `${hits} ${hits === 1 ? "hit" : "hits"}.`;
    S.score("aim", hits); S.play(); if (hits >= 15) S.award("aim15");
    aimGo.disabled = false; aimGo.textContent = "Again"; sfx.good();
  };
  b.on(aimGo, "click", () => {
    hits = 0; left = 20; ms = 1100; run = true; aimGo.disabled = true; aimMsg.textContent = "Go!"; aimMsg.tabIndex = -1; aimMsg.focus({ preventScroll: true });
    $("#aim-h", el).textContent = 0; $("#aim-t", el).textContent = left;
    spawn();
    tick = setInterval(() => { left--; $("#aim-t", el).textContent = left; if (left <= 0) end(); }, 1000);
    b.add(() => clearInterval(tick));
  });
  b.on(field, "click", (e) => {
    if (!e.target.closest(".target") || !run) return;
    hits++; ms = Math.max(MIN, ms * 0.94); $("#aim-h", el).textContent = hits; sfx.pop(); S.drain(0.2); spawn();
  });
  return () => b.end();
};
