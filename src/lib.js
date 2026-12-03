// Shared helpers for every room: DOM shortcuts, cleanup bag, sound, springs, reveal-on-scroll,
// the lying loading bar, and the mood favicon.
import { gsap } from "gsap";
import { animate, inView } from "motion";

export const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const $ = (s, r = document) => r.querySelector(s);
export const pick = (a) => a[(Math.random() * a.length) | 0];
// Fisher-Yates, in place; returns the same array.
export const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const spring = { type: "spring", stiffness: 380, damping: 18 };
export const PAL = ["#FF4FA8", "#2FC4FF", "#2EE6A0", "#A98BFF", "#FF7A1A"];
export const INK = "#1B1F3B"; // matches --ink in style.css so canvases and favicon use the same navy

// Tracks whether an element is on screen, so canvas loops can skip drawing when scrolled away.
export function watch(el, b) {
  const st = { on: true };
  const io = new IntersectionObserver(([e]) => { st.on = e.isIntersecting; });
  io.observe(el);
  b.add(() => io.disconnect());
  return st;
}

// Springy squash on a number that just changed.
export const bump = (el) => { if (!reduced()) animate(el, { scale: [1.4, 1] }, { type: "spring", stiffness: 500, damping: 14 }); };

// Colored paper burst from a point (trophies).
export function confetti(x, y) {
  if (reduced()) return;
  for (let i = 0; i < 18; i++) {
    const d = document.createElement("i");
    d.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:10px;height:10px;border:2px solid ${INK};border-radius:${i % 2 ? "50%" : "2px"};background:${PAL[i % PAL.length]};pointer-events:none;z-index:90`;
    document.body.append(d);
    const a = Math.random() * Math.PI * 2, v = 90 + Math.random() * 150;
    animate(d, { x: Math.cos(a) * v, y: Math.sin(a) * v - 70, rotate: Math.random() * 600, opacity: [1, 0], scale: [1, 0.4] }, { duration: 0.9 + Math.random() * 0.5, ease: "easeOut" }).then(() => d.remove());
  }
}

// Shared interactivity for every room: springy press on buttons and doors, a gentle tilt toward the pointer on
// panels and doors (panels with a canvas are skipped so their pointer maths stay exact), and a bump on counters.
export function enhance(root, b) {
  if (reduced()) return;
  const soft = { type: "spring", stiffness: 300, damping: 22 };
  root.querySelectorAll(".door, .react").forEach((el) => { // buttons already press in CSS
    b.on(el, "pointerdown", () => { if (!el.disabled) animate(el, { scale: 0.94 }, spring); });
    for (const t of ["pointerup", "pointerleave", "pointercancel"]) b.on(el, t, () => animate(el, { scale: 1 }, spring));
  });
  root.querySelectorAll(".panel:not(.quiz), .door").forEach((el) => {
    if (el.querySelector("canvas")) return; // canvases keep their own exact pointer maths (and no :has(), which older Firefox rejects)
    const k = el.classList.contains("door") ? 5 : 2;
    b.on(el, "pointermove", (e) => {
      if (e.pointerType === "touch" || e.buttons) return;
      const r = el.getBoundingClientRect();
      animate(el, { rotateY: ((e.clientX - r.x) / r.width - 0.5) * k * 2, rotateX: -((e.clientY - r.y) / r.height - 0.5) * k * 2, transformPerspective: 900 }, soft);
    });
    b.on(el, "pointerleave", () => animate(el, { rotateX: 0, rotateY: 0 }, soft));
  });
  root.querySelectorAll("#popped, #s-streak, #s-round, #q-s, #q-n, #z-d").forEach((el) => {
    const mo = new MutationObserver(() => bump(el));
    mo.observe(el, { childList: true, characterData: true, subtree: true });
    b.add(() => mo.disconnect());
  });
}

// Collects listeners and timers so a room can undo them all when Barba leaves it.
export function bag() {
  const undo = [];
  return {
    on(t, e, f, o) { t.addEventListener(e, f, o); undo.push(() => t.removeEventListener(e, f, o)); },
    add(f) { undo.push(f); },
    end() { undo.forEach((f) => f()); },
  };
}

// Sound: everything is synthesized with WebAudio (no asset files). One master gain handles the saved mute.
let ac, master, noiseBuf, muted = (() => { try { return localStorage.getItem("bored.mute") === "1"; } catch { return false; } })();
const ctx = () => {
  if (!ac) {
    ac = new AudioContext(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") ac.resume();
  return ac;
};
export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem("bored.mute", m ? "1" : "0"); } catch { /* storage blocked */ }
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.7, ac.currentTime, 0.02);
}
// Browsers block audio until the user has interacted; skip quietly instead of logging warnings.
const canPlay = () => !muted && navigator.userActivation?.hasBeenActive !== false;
function tone({ f = 440, to, dur = 0.1, type = "sine", vol = 0.2, delay = 0 }) {
  if (!canPlay()) return;
  try {
    const a = ctx(), t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
  } catch { /* audio is optional */ }
}
function noise({ from = 400, to = 4000, dur = 0.3, vol = 0.12, q = 0.9, delay = 0 }) {
  if (!canPlay()) return;
  try {
    const a = ctx(), t = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = "bandpass"; f.Q.value = q;
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + 0.02);
  } catch { /* audio is optional */ }
}
const arp = (notes, step, o) => notes.forEach((f, i) => tone({ f, delay: i * step, ...o }));
export const sfx = {
  pop() { const f = 500 + Math.random() * 450; tone({ f, to: f * 0.4, dur: 0.08, vol: 0.25 }); noise({ from: 2400, to: 1200, dur: 0.05, vol: 0.08 }); },
  tap(f = 520) { tone({ f, type: "triangle", dur: 0.07, vol: 0.15 }); },
  hover() { tone({ f: 1300, dur: 0.03, vol: 0.035 }); },
  tick(f = 700) { tone({ f, type: "square", dur: 0.025, vol: 0.05 }); },
  good() { arp([523, 659, 784], 0.07, { type: "triangle", dur: 0.12, vol: 0.15 }); },
  bad() { tone({ f: 220, to: 110, type: "sawtooth", dur: 0.22, vol: 0.1 }); tone({ f: 196, to: 90, type: "sawtooth", dur: 0.22, vol: 0.1, delay: 0.09 }); },
  trophy() { arp([523, 659, 784, 1047], 0.08, { type: "triangle", dur: 0.18, vol: 0.16 }); noise({ from: 3000, to: 9000, dur: 0.5, vol: 0.04, delay: 0.25, q: 2 }); },
  jackpot() { arp([523, 659, 784, 1047, 1319, 1568], 0.06, { type: "triangle", dur: 0.2, vol: 0.15 }); },
  go() { tone({ f: 880, type: "square", dur: 0.16, vol: 0.09 }); },
  lock() { tone({ f: 110, to: 50, dur: 0.22, vol: 0.32 }); },
  whoosh(up = true) { noise({ from: up ? 300 : 3200, to: up ? 3200 : 300, dur: 0.55, vol: 0.14, q: 0.7 }); },
  menu(open) { tone({ f: open ? 400 : 800, to: open ? 800 : 400, type: "triangle", dur: 0.14, vol: 0.14 }); },
  bounce(speed) { tone({ f: 170, to: 70, dur: 0.1, vol: Math.min(0.3, speed / 50) }); },
  clack() { tone({ f: 900, to: 500, type: "triangle", dur: 0.05, vol: 0.12 }); },
  fling(speed) { noise({ from: 500, to: 2600, dur: 0.3, vol: Math.min(0.2, speed / 200), q: 0.6 }); },
  sigh() { tone({ f: 500, to: 200, dur: 0.7, vol: 0.09 }); },
  // Continuous drone for The Zoom: call set(speed 0..1) each frame, stop() when leaving.
  hum() {
    if (!canPlay() && muted === false) return { set() {}, stop() {} };
    try {
      const a = ctx(), o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain();
      o.type = "sine"; o2.type = "triangle"; g.gain.value = 0;
      o.connect(g); o2.connect(g); g.connect(master); o.start(); o2.start();
      return {
        set(s) { const k = Math.min(1, s * 14); o.frequency.setTargetAtTime(70 + k * 90, a.currentTime, 0.1); o2.frequency.setTargetAtTime(105 + k * 140, a.currentTime, 0.1); g.gain.setTargetAtTime(0.02 + k * 0.1, a.currentTime, 0.12); },
        stop() { g.gain.setTargetAtTime(0, a.currentTime, 0.05); o.stop(a.currentTime + 0.3); o2.stop(a.currentTime + 0.3); },
      };
    } catch { return { set() {}, stop() {} }; }
  },
};
export const blip = (f) => sfx.tap(f);

// Element drifts toward the pointer, then springs back.
export function magnet(el, b) {
  b.on(el, "pointerenter", () => sfx.hover());
  if (reduced()) return;
  b.on(el, "pointermove", (e) => {
    const r = el.getBoundingClientRect();
    animate(el, { x: (e.clientX - r.x - r.width / 2) * 0.05, y: (e.clientY - r.y - r.height / 2) * 0.05 }, spring);
  });
  b.on(el, "pointerleave", () => animate(el, { x: 0, y: 0 }, spring));
}

// Scroll-reveal: each .reveal springs in when it actually enters the viewport (Motion inView).
export function reveal(container, delay = 0) {
  if (reduced()) return () => {};
  // Content must never stay hidden: anything the observer has not revealed within a few seconds is shown anyway.
  const els = [...container.querySelectorAll(".reveal")];
  const show = (el, i) => {
    if (el._shown) return;
    el._shown = true;
    animate(el, { opacity: [0, 1], y: [40, 0], rotate: [-1.5, 0] }, { type: "spring", stiffness: 200, damping: 20, delay: delay + (i % 4) * 0.06 });
  };
  const stops = els.map((el, i) => { el.style.opacity = 0; return inView(el, () => show(el, i), { amount: 0.01, margin: "0px 0px 15% 0px" }); });
  const safety = setTimeout(() => els.forEach(show), 2000 + delay * 1000);
  return () => { clearTimeout(safety); stops.forEach((stop) => stop()); els.forEach((el) => { if (!el._shown) el.style.opacity = ""; }); };
}

// A progress bar that lies: races ahead, stalls at 99, falls back, and can be poked.
// Resolves honestly at the end. `done` fires once at 100%.
const LIES = [
  [0.45, 1.6, "Reticulating fun..."], [0.62, 1.1, "Warming up the giggles"], [0.62, 1.0, "Asking the server nicely"],
  [0.99, 2.2, "Almost there"], [0.99, 1.6, "Almost there (not really)"], [0.12, 0.5, "Oops. Recalculating"],
  [0.8, 2.6, "Downloading more boredom to remove"], [0.97, 2.0, "So close"], [0.97, 1.4, "Counting to ten, twice"],
  [1, 0.7, "Done. The fun was inside you all along."],
];
export function lyingBar({ root, fill, pct, msg, done, speed = 1 }) {
  const p = { v: 0 };
  let tl, step = 0;
  const paint = () => {
    // Tick every 5% with a rising pitch; a sad drop when the bar falls back.
    const s = Math.floor(p.v * 20);
    if (s > step) sfx.tick(300 + p.v * 700);
    step = s;
    fill.style.transform = `scaleX(${p.v})`;
    pct.textContent = Math.round(p.v * 100) + "%";
    root.setAttribute("aria-valuenow", Math.round(p.v * 100));
  };
  return {
    start() {
      tl?.kill(); p.v = 0; step = 0; paint();
      const k = reduced() ? 0.15 : speed;
      tl = gsap.timeline({ onUpdate: paint, onComplete: () => { paint(); done?.(); } });
      let last = 0;
      for (const [v, d, text] of LIES) {
        tl.call(() => (msg.textContent = text));
        if (v < last - 0.2) tl.call(() => sfx.bad()); // the bar falls back: sad drop
        last = v;
        tl.to(p, { v, duration: d * k, ease: v === p.v ? "none" : "power1.inOut" });
      }
    },
    poke() {
      if (!tl || !tl.isActive()) return;
      sfx.bad(); tl.time(Math.max(0, tl.time() - 1.5));
      msg.textContent = "Hey. Stop poking it.";
    },
    stop() { tl?.kill(); },
  };
}

// Tab icon that changes mood: happy, bored, or yay.
export function favicon(mood) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d");
  x.fillStyle = { happy: "#FF4FA8", bored: "#FFD60A", yay: "#2EE6A0" }[mood];
  x.strokeStyle = INK; x.fillStyle = x.fillStyle; x.lineWidth = 5;
  x.beginPath(); x.arc(32, 32, 26, 0, 7); x.fill(); x.stroke();
  x.fillStyle = INK; x.lineWidth = 4; x.lineCap = "round"; x.lineJoin = "round";
  if (mood === "bored") { x.fillRect(18, 26, 10, 4); x.fillRect(36, 26, 10, 4); x.fillRect(22, 43, 20, 4); }
  else if (mood === "yay") {
    x.beginPath(); x.moveTo(17, 31); x.lineTo(24, 22); x.lineTo(31, 31); x.moveTo(33, 31); x.lineTo(40, 22); x.lineTo(47, 31); x.stroke();
    x.beginPath(); x.arc(32, 40, 9, 0, Math.PI); x.fill();
  } else {
    x.beginPath(); x.arc(24, 27, 4, 0, 7); x.arc(40, 27, 4, 0, 7); x.fill();
    x.beginPath(); x.arc(32, 36, 10, 0.25, Math.PI - 0.25); x.stroke();
  }
  let link = document.querySelector("link[rel~=icon]");
  if (!link) { link = document.createElement("link"); link.rel = "icon"; document.head.append(link); }
  link.type = "image/png"; link.href = c.toDataURL();
}
