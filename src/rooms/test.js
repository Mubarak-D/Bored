// Test and Play wings: Challenges (hold, reaction, do-not, stillness) and Roulette (dares, would-you-rather, fake installer).
import { gsap } from "gsap";
import { animate } from "motion";
import * as S from "../store.js";
import { $, bag, lyingBar, pick, reduced, shuffle, spring, sfx } from "../lib.js";
import { DARES as DARE_POOL, WYR as WYR_POOL } from "../data.js";

export const challenge = (el) => {
  const b = bag();

  // Hold for 5.00 with the clock hidden after 1.5 s.
  const hold = $("#hold", el), out = $("#hold-out", el);
  let t0 = 0, raf;
  const show = () => {
    const t = (performance.now() - t0) / 1000;
    out.textContent = t < 1.5 ? t.toFixed(2) : "?.??";
    raf = requestAnimationFrame(show);
  };
  const down = () => { if (t0) return; t0 = performance.now(); sfx.tap(300); show(); };
  const up = () => {
    if (!t0) return;
    cancelAnimationFrame(raf);
    const t = (performance.now() - t0) / 1000, off = t - 5; t0 = 0;
    out.textContent = `${t.toFixed(2)}s (${off >= 0 ? "+" : ""}${off.toFixed(2)})`;
    sfx.tap(Math.abs(off) <= 0.05 ? 900 : 260); S.play(); S.score("hold", +Math.abs(off).toFixed(2)); if (Math.abs(off) <= 0.05) S.award("five");
  };
  // A cancelled touch or a lost window focus must not leave the timer running.
  const cancel = () => { if (!t0) return; cancelAnimationFrame(raf); t0 = 0; out.textContent = "Cancelled"; };
  b.on(hold, "pointerdown", down); b.on(window, "pointerup", up);
  b.on(hold, "pointercancel", cancel); b.on(window, "blur", cancel);
  b.on(hold, "keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); down(); } });
  b.on(hold, "keyup", (e) => { if (e.key === " " || e.key === "Enter") up(); });
  b.add(() => cancelAnimationFrame(raf));

  // Reaction time.
  const re = $("#react", el), ro = $("#react-out", el);
  let state = "idle", timer, tgo;
  b.on(re, "click", () => {
    if (state === "idle") {
      state = "wait"; sfx.tap(260); re.className = "react wait"; re.textContent = "Wait for it"; ro.innerHTML = "&nbsp;";
      timer = setTimeout(() => { state = "go"; re.className = "react go"; re.textContent = "NOW"; tgo = performance.now(); sfx.go(); }, 1200 + Math.random() * 2400);
    } else if (state === "wait") {
      clearTimeout(timer); state = "idle"; sfx.bad(); re.className = "react"; re.textContent = "Too early. Click to retry";
    } else {
      const ms = Math.round(performance.now() - tgo);
      state = "idle"; re.className = "react"; re.textContent = "Click to go again"; ro.textContent = `${ms} ms`; sfx.good(); S.score("reaction", ms);
      S.play(); if (ms < 250) S.award("reaction"); if (ms < 200) S.award("fast");
    }
  });
  b.add(() => clearTimeout(timer));

  // The button that said not to.
  const dont = $("#dont", el), dout = $("#dont-out", el);
  const lines = ["Hey.", "I said do not.", "Why would you.", "Okay, you are persistent.", "Fine. You win."];
  let c = 0;
  b.on(dont, "click", () => {
    dout.textContent = `${lines[Math.min(c, lines.length - 1)]} (${Math.min(c + 1, 5)} of 5)`; c++; S.drain(1); sfx.tap(200 + c * 110);
    dont.textContent = ["Seriously, do not", "Last warning", "Stop it", "Please", "Do not click this"][c % 5];
    if (c >= 3 && !reduced()) animate(dont, { x: (Math.random() - 0.5) * 120, y: (Math.random() - 0.5) * 40 }, spring);
    if (c >= 5) S.award("weak");
  });

  // Ten seconds of nothing: any move, key, touch or scroll fails it (after a short grace period).
  const still = $("#still", el), bar = $("#still-bar", el), sout = $("#still-out", el);
  let run = false, tStart = 0, sx = null, sy = null, tw;
  const fail = () => {
    if (!run || performance.now() - tStart < 600) return;
    run = false; tw?.kill(); gsap.set(bar, { scaleX: 0 }); sfx.bad();
    const secs = ((performance.now() - tStart) / 1000).toFixed(1);
    if (+secs >= 1) S.score("still", +secs);
    sout.textContent = `You moved at ${secs}s. ${secs > 7 ? "So close it hurts." : "Fidgety."}`;
    still.disabled = false; still.textContent = "Try again";
  };
  b.on(still, "click", () => {
    if (run) return;
    run = true; tStart = performance.now(); sx = sy = null; still.disabled = true; still.textContent = "Shhh..."; sfx.tap(240);
    sout.textContent = "Do nothing.";
    tw = gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: 10, ease: "none", onComplete: () => {
      run = false; still.disabled = false; still.textContent = "Again";
      sout.textContent = "Ten seconds. Zen achieved."; S.score("still", 10); S.award("still"); S.play();
    } });
  });
  b.on(window, "pointermove", (e) => {
    if (!run || performance.now() - tStart < 600) return;
    if (sx === null) { sx = e.clientX; sy = e.clientY; return; }
    if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) fail();
  });
  ["keydown", "pointerdown", "wheel", "touchmove"].forEach((t) => b.on(window, t, fail, { passive: true }));
  b.add(() => tw?.kill());
  return () => b.end();
};

export const roulette = (el) => {
  const b = bag();
  // Fresh random order on every visit, so the reel and the would-you-rathers never feel the same twice.
  const DARES = shuffle([...DARE_POOL]), WYR = shuffle([...WYR_POOL]);
  const reel = $("#reel", el), spin = $("#spin", el);
  b.on(spin, "click", () => {
    spin.disabled = true; reel.classList.remove("win");
    const jackpot = Math.random() < 0.125, start = (Math.random() * DARES.length) | 0, end = start + 24 + ((Math.random() * DARES.length) | 0);
    const p = { i: start }; let lastN = start;
    const land = () => {
      reel.textContent = jackpot ? "JACKPOT. Lie down and stare at the ceiling, guilt free." : DARES[end % DARES.length];
      const sr = $("#reel-sr", el); if (sr) sr.textContent = reel.textContent; // announce only the final dare
      if (jackpot) { reel.classList.add("win"); sfx.jackpot(); S.award("lucky"); } else sfx.good();
      spin.disabled = false; S.play();
    };
    if (reduced()) return land();
    tw = gsap.to(p, { i: end, duration: 2.4, ease: "power4.out", onUpdate: () => { const n = Math.round(p.i); if (n !== lastN) { lastN = n; sfx.tick(500 + (n % 5) * 90); } reel.textContent = DARES[n % DARES.length]; }, onComplete: land });
  });
  let tw; // the spin tween: kill it on leave so a late landing can't award a jackpot on another page
  b.add(() => tw?.kill());

  // Would you rather, with believable fake percentages.
  const box = $("#wyr", el);
  let k = (Math.random() * WYR.length) | 0;
  const hash = (s) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const render = () => {
    const [a, c] = WYR[k % WYR.length];
    box.innerHTML = "";
    const pa = 22 + (hash(a) % 57);
    [[a, pa], [c, 100 - pa]].forEach(([t]) => {
      const x = document.createElement("button"); x.className = "btn"; x.innerHTML = "<span></span><span class='pct'></span>";
      x.firstChild.textContent = t;
      x.onclick = () => {
        box.querySelectorAll(".btn").forEach((y, j) => { y.disabled = true; const n = { v: 0 }, to = j ? 100 - pa : pa; gsap.to(n, { v: to, duration: 0.8, onUpdate: () => (y.lastChild.textContent = Math.round(n.v) + "%") }); });
        S.play(); sfx.tap(640);
        const nx = document.createElement("button"); nx.className = "btn ghost"; nx.textContent = "Next one"; nx.onclick = () => { k++; render(); };
        box.append(nx);
      };
      box.append(x);
    });
  };
  render();

  // Install fun.exe: the same lying bar as the intro screen, on demand.
  const loader = $("#loader", el), go = $("#loader-go", el);
  const lb = lyingBar({ root: loader, fill: $("#loader-fill", el), pct: $("#loader-pct", el), msg: $("#loader-msg", el),
    done: () => { S.award("patient"); S.play(); go.disabled = false; go.textContent = "Install again"; } });
  b.on(go, "click", () => { go.disabled = true; lb.start(); });
  b.on(loader, "click", () => lb.poke());
  b.add(() => lb.stop());
  return () => b.end();
};
