import "@fontsource/fredoka/latin-500.css";
import "@fontsource/fredoka/latin-700.css";
import "@fontsource/nunito/latin-400.css";
import "@fontsource/nunito/latin-700.css";
import "@fontsource/permanent-marker/latin-400.css";
import "./style.css";
import barba from "@barba/core";
import { gsap } from "gsap";
import { rooms } from "./rooms/index.js";
import { animate, scroll } from "motion";
import { $, bag, reduced, reveal, lyingBar, favicon, sfx, isMuted, setMuted, enhance, pick, PAL } from "./lib.js";
import meta from "./rooms-meta.json";
import * as S from "./store.js";

const curtain = $(".curtain");
const ctitle = $("#ctitle");

// Where the last click happened: the curtain opens from the thing you clicked.
let origin = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener("click", (e) => { origin = { x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 }; }, true);
const radius = () => Math.hypot(innerWidth, innerHeight);
const circle = (r) => `circle(${r}px at ${origin.x}px ${origin.y}px)`;

// Locks: The Zoom opens after a couple of trophies. Soft lock, applied to home doors and the Rooms menu.
const trophyCount = () => Object.keys(S.get().trophies).length;
function applyLocks() {
  document.querySelectorAll("[data-unlock]").forEach((a) => {
    const locked = trophyCount() < +a.dataset.unlock;
    a.classList.toggle("locked", locked);
    a.setAttribute("aria-disabled", locked);
    const tag = a.querySelector(".lock");
    if (tag) { tag.hidden = !locked; tag.textContent = `Locked. ${trophyCount()} of ${a.dataset.unlock} trophies.`; }
  });
}
addEventListener("click", (e) => {
  const a = e.target.closest?.("a[data-unlock]");
  if (a && trophyCount() < +a.dataset.unlock) {
    e.preventDefault(); e.stopImmediatePropagation();
    sfx.lock(); S.toast("Locked", `Earn ${a.dataset.unlock} trophies first. Poke around.`);
  }
}, true);
addEventListener("trophy", applyLocks);
addEventListener("trophy", () => sfx.trophy());

// Sound toggle (saved). Sound only starts after the first click or key press, as browsers require.
const snd = $("#snd");
const paintSnd = () => snd.setAttribute("aria-pressed", !isMuted()); // the label stays "Sound"; aria-pressed carries the state
snd.addEventListener("click", () => { setMuted(!isMuted()); paintSnd(); if (!isMuted()) sfx.tap(760); });
paintSnd();

// The HUD squashes slightly as you scroll away from the top.
if (!reduced()) scroll(animate(".hud", { scale: [1, 0.965] }), { offset: [0, 280] });

// Rooms menu overlay.
const menu = $("#menu"), menuBtn = $("#menu-btn");
function toggleMenu(open) {
  const show = open ?? menu.hidden;
  menuBtn.setAttribute("aria-expanded", show);
  menuBtn.textContent = show ? "Close" : "Rooms"; sfx.menu(show);
  $("main").inert = show; // keep focus inside the overlay while it is open
  if (show) {
    menu.hidden = false;
    if (!reduced()) gsap.from(menu.children, { y: 40, autoAlpha: 0, scale: 0.94, stagger: 0.05, duration: 0.5, ease: "back.out(1.5)", clearProps: "all" });
    menu.querySelector("a")?.focus();
  } else { menu.hidden = true; menuBtn.focus({ preventScroll: true }); }
}
menuBtn.addEventListener("click", () => toggleMenu());
menu.addEventListener("click", (e) => { if (e.target.closest("a:not(.locked)")) { menu.hidden = true; $("main").inert = false; menuBtn.setAttribute("aria-expanded", false); menuBtn.textContent = "Rooms"; } });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) toggleMenu(false); });

// Random page transitions: a different wipe each time (never the same twice in a row), plus a random quip
// and a spinning sticker. Each variant has cover() (hides the old page) and reveal() (opens onto the new one).
const cquip = $("#cquip");
const QUIPS = ["Hold tight.", "Reticulating fun...", "Poking the server, nicely.", "Stretching pixels.", "Almost bored enough.", "Shuffling the deck.", "Warming up the confetti.", "Calibrating giggles.", "Fetching a fresh room.", "Do not blink.", "Dusting off the buttons.", "One moment of suspense."];
const tilesEl = document.createElement("div");
tilesEl.className = "ctiles"; tilesEl.setAttribute("aria-hidden", "true"); document.body.append(tilesEl);
const spinner = document.createElement("i");
spinner.className = "cspin"; curtain.append(spinner);
const grid = (cols, rows, color) => {
  tilesEl.innerHTML = ""; tilesEl.style.setProperty("--cols", cols); tilesEl.style.setProperty("--rows", rows);
  for (let i = 0; i < cols * rows; i++) { const t = document.createElement("i"); t.style.background = color; tilesEl.append(t); }
  return [...tilesEl.children];
};
const clip = (from, to, out) => ({
  cover: (c) => { gsap.set(curtain, { backgroundColor: c, autoAlpha: 1, clipPath: from }); return gsap.to(curtain, { clipPath: to, duration: 0.4, ease: "power4.inOut" }); },
  reveal: () => gsap.to(curtain, { clipPath: out, duration: 0.4, ease: "power4.inOut" }),
});
const VARIANTS = {
  circle: {
    cover: (c) => { gsap.set(curtain, { backgroundColor: c, autoAlpha: 1, clipPath: circle(0) }); return gsap.to(curtain, { clipPath: circle(radius()), duration: 0.5, ease: "power3.inOut" }); },
    reveal: () => gsap.to(curtain, { clipPath: circle(0), duration: 0.5, ease: "power3.inOut" }),
  },
  up: clip("inset(100% 0% 0% 0%)", "inset(0% 0% 0% 0%)", "inset(0% 0% 100% 0%)"),
  side: clip("inset(0% 100% 0% 0%)", "inset(0% 0% 0% 0%)", "inset(0% 0% 0% 100%)"),
  diagonal: clip("polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)", "polygon(0% 0%, 130% 0%, 100% 100%, 0% 100%)", "polygon(130% 0%, 130% 0%, 100% 100%, 130% 100%)"),
  blinds: {
    cover: (c) => { const bars = grid(1, 7, c); gsap.set(curtain, { backgroundColor: "transparent", clipPath: "none", autoAlpha: 1 }); return gsap.fromTo(bars, { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, duration: 0.3, stagger: 0.04, ease: "power3.out" }); },
    reveal: () => gsap.to(tilesEl.children, { scaleX: 0, transformOrigin: "right center", duration: 0.3, stagger: 0.04, ease: "power3.in" }),
  },
  blocks: {
    cover: (c) => { const t = grid(8, 5, c); gsap.set(curtain, { backgroundColor: "transparent", clipPath: "none", autoAlpha: 1 }); return gsap.fromTo(t, { scale: 0 }, { scale: 1.06, duration: 0.28, stagger: { amount: 0.4, from: "random" }, ease: "back.out(1.6)" }); },
    reveal: () => gsap.to(tilesEl.children, { scale: 0, duration: 0.22, stagger: { amount: 0.35, from: "random" }, ease: "power2.in" }),
  },
};
let lastVariant = "", cur = null;

let cleanup = null, stopReveal = null, intro = 0.1, fx = null, baseTitle = document.title;

// Count page views after Barba swaps pages (the first load is counted by the script itself). No-op unless the counter is on.
barba.hooks.after(() => window.goatcounter?.count?.({ path: location.pathname }));

barba.init({
  preventRunning: true,
  transitions: [{
    name: "curtain",
    async leave({ current, next }) {
      if (reduced()) { await gsap.to(current.container, { autoAlpha: 0, duration: 0.15 }); current.container.style.display = "none"; return; }
      sfx.whoosh(true);
      lastVariant = pick(Object.keys(VARIANTS).filter((n) => n !== lastVariant)); cur = VARIANTS[lastVariant];
      // Barba has not fetched the next page yet, so its namespace is unknown here: read it from the URL.
      const p = next.url.path, ns = p === "/" || p === "/index.html" ? "home" : p.replace(/^\//, "").replace(/\.html$/, "");
      ctitle.textContent = meta[ns]?.title || ""; cquip.textContent = pick(QUIPS);
      // A random spinning sticker: new shape, color and spot each time.
      spinner.style.cssText = `left:${10 + Math.random() * 70}%;top:${10 + Math.random() * 70}%;background:${pick(PAL)};border-radius:${pick(["50%", "22%", "0%", "50% 0 50% 0"])}`;
      gsap.set([ctitle, cquip, spinner], { autoAlpha: 0, yPercent: 40 });
      await cur.cover(meta[ns]?.color || "#FF4FA8");
      // The curtain now hides the old page. Take it out of the layout so it can not show through when the curtain opens.
      current.container.style.display = "none";
      gsap.fromTo(spinner, { scale: 0, rotate: -90 }, { scale: 1, rotate: 360, autoAlpha: 1, yPercent: 0, duration: 0.7, ease: "back.out(2)" });
      await gsap.to([ctitle, cquip], { yPercent: 0, autoAlpha: 1, duration: 0.25, stagger: 0.06, ease: "back.out(2)" });
    },
    async enter({ next }) {
      scrollTo(0, 0);
      intro = 0.3;
      if (reduced()) return gsap.from(next.container, { autoAlpha: 0, duration: 0.15 });
      await gsap.to([ctitle, cquip, spinner], { yPercent: -30, autoAlpha: 0, duration: 0.18, delay: 0.05, ease: "power2.in" });
      sfx.whoosh(false); // the opening whoosh lands with the reveal, not before the title leaves
      await (cur ? cur.reveal() : null);
      gsap.set(curtain, { autoAlpha: 0 }); tilesEl.innerHTML = "";
    },
  }],
  views: Object.keys(rooms).map((ns) => ({
    namespace: ns,
    beforeEnter({ next }) {
      document.body.dataset.ns = ns;
      cleanup = rooms[ns](next.container, intro);
      stopReveal = reveal(next.container, intro);
      fx = bag(); enhance(next.container, fx);
      S.visit(ns);
      applyLocks();
    },
    afterEnter({ next }) { next.container.querySelector("h1")?.focus({ preventScroll: true }); if (document.title !== "Still there?") baseTitle = document.title; },
    beforeLeave() { cleanup?.(); stopReveal?.(); fx?.end(); cleanup = stopReveal = fx = null; },
  })),
});

S.paint(true);

// Incoming challenge link (#c=game~score~name): remember it and say who is daring you.
// A dare link opens with a banner that stays until you finish or dismiss it.
const dare = S.readChallenge();
if (dare) {
  const bar = document.createElement("div");
  bar.className = "dare"; bar.setAttribute("role", "status");
  const txt = document.createElement("span");
  txt.textContent = `${dare.who} got ${S.fmt(dare.game, dare.v)} on ${S.GAMES[dare.game].label}. Beat it.`;
  const x = document.createElement("button");
  x.className = "btn ghost"; x.textContent = "Dismiss"; x.onclick = () => bar.remove();
  bar.append(txt, x); document.body.append(bar);
  addEventListener("dare", () => { bar.classList.add("won"); txt.textContent = `You beat ${dare.who}!`; setTimeout(() => bar.remove(), 6000); });
}
// After 12 plays in one visit: a gentle full stop. Stopping is the first and default choice. No countdown, no guilt.
addEventListener("enough", () => {
  if (document.querySelector(".stopcard")) return;
  const d = document.createElement("dialog"); d.className = "stopcard";
  d.innerHTML = `<h2>That is 12 rounds. Good place to stop.</h2><p>Stand up, look at something far away, and come back later. Nothing is lost, your trophies are saved.</p><div class="row"><a class="btn" href="/jumpstart.html#quiet" autofocus>Take a quiet minute</a><button class="btn ghost" type="button">Keep playing</button></div>`;
  d.querySelector("button").onclick = () => d.close();
  d.querySelector("a").onclick = () => d.close();
  d.addEventListener("close", () => d.remove());
  document.body.append(d); d.showModal();
});
if (S.get().streak >= 3) setTimeout(() => S.award("streak3"), 4000);

// First-visit tip, and a warm welcome back for returning players.
try {
  if (!localStorage.getItem("bored.tip")) {
    localStorage.setItem("bored.tip", "1");
    setTimeout(() => S.toast("The boredom meter", "Play things to lower the number up there. Trophies drop it the most."), 2500);
  } else if (S.get().streak > 1 && !sessionStorage.getItem("bored.hi")) {
    sessionStorage.setItem("bored.hi", "1");
    setTimeout(() => S.toast("Welcome back", `Day ${S.get().streak} in a row. Nice.`), 2500);
  }
} catch { /* storage blocked */ }

// First-visit gate: a loading screen that lies. Wait it out or skip it, both earn a trophy.
const introSeen = (() => { try { return localStorage.getItem("bored.intro"); } catch { return "1"; } })();
if (!reduced() && !introSeen) {
  const gate = document.createElement("div");
  gate.className = "gate"; gate.setAttribute("role", "dialog"); gate.setAttribute("aria-modal", "true"); gate.setAttribute("aria-label", "Loading");
  gate.innerHTML = `<h2 id="gate-title">Loading the fun...</h2>
    <div class="loader" id="gate-loader" role="progressbar" aria-labelledby="gate-title" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><u></u><b>0%</b></div>
    <p class="result" aria-live="polite">Warming up.</p><div class="btnrow" style="justify-content:center"><button class="btn">Skip this</button></div>`;
  document.body.append(gate);
  // While the gate is up, the page behind it is inert so Tab cannot reach hidden content.
  let closed = false;
  const mainEl = $("main"), hudEl = $(".hud");
  mainEl.inert = true; hudEl.inert = true;
  const close = (id) => {
    if (closed) return; closed = true;
    try { localStorage.setItem("bored.intro", "1"); } catch { /* storage blocked */ }
    lb.stop(); S.award(id);
    gsap.to(gate, { yPercent: -100, duration: 0.7, ease: "power3.inOut", onComplete: () => { gate.remove(); mainEl.inert = false; hudEl.inert = false; mainEl.querySelector("h1")?.focus({ preventScroll: true }); } });
    removeEventListener("keydown", esc);
  };
  const esc = (e) => { if (e.key === "Escape") close("rude"); };
  const lb = lyingBar({ root: $(".loader", gate), fill: $("u", gate), pct: $("b", gate), msg: $(".result", gate), done: () => close("patient"), speed: 0.4 });
  $(".loader", gate).addEventListener("click", () => lb.poke());
  $("button", gate).addEventListener("click", () => close("rude"));
  addEventListener("keydown", esc);
  $("button", gate).focus();
  lb.start();
}

// Time on site, saved every 5 s while the tab is visible.
setInterval(() => { if (!document.hidden) S.tick(5); }, 5000);

// Favicon mood: bored while the meter is high, happy when it drops, yay for a moment after a trophy, bored again when idle.
let idle = 0, nagged = false, yayUntil = 0, shown = "";
const setIcon = () => {
  const mood = idle >= 30 ? "bored" : performance.now() < yayUntil ? "yay" : S.get().meter >= 70 ? "bored" : "happy";
  if (mood !== shown) { shown = mood; favicon(mood); }
};
addEventListener("trophy", () => { yayUntil = performance.now() + 2500; setIcon(); setTimeout(setIcon, 2600); });
setIcon(); setInterval(setIcon, 1500);

// Idle: the site notices and the meter creeps back up.
const wake = () => { idle = 0; nagged = false; if (document.title === "Still there?") document.title = baseTitle; setIcon(); };
["pointermove", "keydown", "pointerdown"].forEach((e) => addEventListener(e, wake, { passive: true }));
setInterval(() => {
  if (document.hidden) return; // a background tab is not "idle"
  idle += 5;
  if (idle < 30) return;
  if (document.title !== "Still there?") baseTitle = document.title;
  document.title = "Still there?"; setIcon();
  S.drain(-3);
  if (!nagged) { nagged = true; sfx.sigh(); S.toast("Getting bored again?", "The number is climbing. Go poke something."); }
}, 5000);

// Easter eggs: Konami code, and seven quick logo clicks.
const code = "ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a";
let seq = [];
addEventListener("keydown", (e) => {
  seq = [...seq, e.key].slice(-10);
  if (seq.join() === code) {
    S.award("konami");
    if (!reduced()) gsap.fromTo("main", { rotation: 0 }, { rotation: 360, duration: 1.2, ease: "power4.inOut", clearProps: "transform" });
  }
});
let hits = [];
$("#logo").addEventListener("click", () => {
  const now = Date.now();
  hits = [...hits.filter((t) => now - t < 3000), now];
  if (hits.length >= 7) {
    hits = [];
    S.award("flip");
    if (!reduced()) gsap.fromTo("main", { rotation: 0 }, { rotation: 180, duration: 0.8, yoyo: true, repeat: 1, repeatDelay: 1.2, ease: "back.inOut(1.4)", clearProps: "transform" });
  }
});
