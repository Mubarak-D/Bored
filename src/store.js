// Tiny localStorage store: meter, rooms visited, trophies, streak, plays.
import { gsap } from "gsap";
import { confetti, shuffle } from "./lib.js";

const KEY = "bored.v1";
// Local calendar day, so the streak rolls over at the player's midnight, not UTC midnight.
const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const blank = () => ({ meter: 100, rooms: [], trophies: {}, plays: 0, streak: 1, last: day(), secs: 0, scores: {}, name: "You", email: "", btype: "", seen: { myths: [] }, daily: { date: "", done: false } });

export const TROPHIES = {
  pop: ["First Pop", "Pop one bubble."],
  wrap: ["Wrap Star", "Pop the whole sheet."],
  stroop: ["Color Blind-ish", "Get 5 Stroop answers right in a row."],
  reaction: ["Twitchy", "React in under 250 ms."],
  five: ["Five Alive", "Hold for 5.00 seconds, within 0.05."],
  weak: ["Weak Willed", "Click the button that said not to."],
  lucky: ["Jackpot", "Hit the jackpot on the dare reel."],
  konami: ["Old School", "Enter the code you know."],
  flip: ["Seven Clicks", "Poke the logo until it has had enough."],
  tour: ["Tourist", "Visit every playable room."],
  mind: ["Mind Reader", "Finish the mind reading trick."],
  eyes: ["Eyes Lie", "Answer all four illusions."],
  eagle: ["Eagle Eyes", "Get all four illusions right."],
  memory: ["Myth Buster", "Finish the Myth Check."],
  sharp: ["Sharp Memory", "Get 6 or more right in the Myth Check."],
  daily: ["Daily Done", "Finish a daily dare."],
  know: ["Know Thyself", "Find out your boredom type."],
  friend: ["Friend Beaten", "Beat a friend's challenge score."],
  profile: ["Introductions", "Save your name."],
  doodle: ["Doodler", "Finish a doodle prompt."],
  simon6: ["Good Memory", "Reach round 6 in Simon says."],
  aim15: ["Sharpshooter", "Hit 15 targets in Target dash."],
  night: ["Night Owl", "Play after 10 pm."],
  early: ["Early Bird", "Play before 7 am."],
  hour: ["Marathon", "Spend 10 minutes here."],
  ten: ["Collector", "Earn 10 trophies."],
  perfect: ["Perfect Ink", "Score 10 of 10 on Ink vs. word."],
  fast: ["Lightning", "React in under 200 ms."],
  bottomless: ["Bottomless", "Zoom 100 layers deep."],
  cured: ["Cured", "Get the boredom meter below 10."],
  streak3: ["Regular", "Reach a 3 day streak."],
  mythstreak: ["Myth Slayer", "Get 8 myths right in a row."],
  fling: ["Flick Master", "Fling a blob really hard."],
  still: ["Zen Master", "Do nothing for 10 whole seconds."],
  patient: ["Patient One", "Let the fake loading bar finish."],
  rude: ["Skipper", "Skip the fake loading screen."],
  scaler: ["Bigger Fish", "Meet the whole food chain in Bigger Fish mode."],
  wild: ["Wild Bubble", "Find the secret bubble. It is not always there."],
  quiet: ["Quiet Minute", "Sit quietly for one whole minute."],
  reset: ["Reset", "Finish a two minute Jump-start."],
  deep: ["Deep Diver", "Zoom 40 layers deep."],
};

export const PLAYABLE = ["jumpstart", "fidget", "mind", "boredom", "illusions", "quiz", "challenge", "arcade", "roulette", "doodle", "zoom"];

// Load defensively: corrupt JSON, blocked storage or wrong types fall back to defaults instead of crashing the app.
function load() {
  const base = blank();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      for (const k of Object.keys(base)) {
        if (!(k in raw)) continue;
        const v = raw[k], t = base[k];
        const ok = Array.isArray(t) ? Array.isArray(v)
          : t && typeof t === "object" ? v && typeof v === "object" && !Array.isArray(v)
          : typeof v === typeof t && (typeof v !== "number" || Number.isFinite(v));
        if (ok) base[k] = v;
      }
    }
  } catch { /* start fresh */ }
  return base;
}
let s = load();
let warned = false;
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(s)); }
  catch { if (!warned) { warned = true; setTimeout(() => toast("Progress will not be saved", "Your browser is blocking storage, so scores reset when you leave."), 600); } }
};
// Another tab saved: take its state instead of overwriting it with ours.
addEventListener("storage", (e) => { if (e.key === KEY) { s = load(); paint(true); } });

// Streak: consecutive days with a visit.
if (s.last !== day()) {
  const gap = (new Date(day()) - new Date(s.last)) / 864e5;
  // One missed day is forgiven: the streak holds instead of resetting.
  s.streak = gap === 1 ? s.streak + 1 : gap === 2 ? s.streak : 1;
  s.last = day();
  save();
}

s.scores ||= {}; s.name ||= "You";
export const get = () => s;
export const reset = () => { s = blank(); save(); paint(true); };

// Scoreboard: top 5 runs per game, kept on this device. "high" means bigger is better.
export const GAMES = {
  stroop: { label: "Ink vs. word", unit: "of 10", better: "high", room: "/mind.html" },
  quiz: { label: "Myth Check", unit: "of 10", better: "high", room: "/quiz.html" },
  simon: { label: "Simon says", unit: "rounds", better: "high", room: "/arcade.html" },
  aim: { label: "Target dash", unit: "hits", better: "high", room: "/arcade.html" },
  illusions: { label: "Illusions", unit: "of 4", better: "high", room: "/illusions.html" },
  reaction: { label: "Reaction", unit: "ms", better: "low", room: "/challenge.html" },
  hold: { label: "Hold for 5.00", unit: "s off", better: "low", room: "/challenge.html" },
  still: { label: "Ten seconds of nothing", unit: "s", better: "high", room: "/challenge.html" },
  zoom: { label: "The Zoom", unit: "layers", better: "high", room: "/zoom.html" },
};
export const fmt = (game, v) => (game === "hold" ? v.toFixed(2) : game === "still" ? v.toFixed(1) : String(v)) + " " + GAMES[game].unit;
export function score(game, v, note = "") {
  const g = GAMES[game];
  if (!g || !Number.isFinite(v)) return false;
  const list = (s.scores[game] ||= []);
  const beats = (a, b) => (g.better === "high" ? a > b : a < b);
  const isBest = list.length > 0 && beats(v, list[0].v);
  list.push({ v, note, who: s.name, t: Date.now() });
  list.sort((a, b) => (g.better === "high" ? b.v - a.v : a.v - b.v));
  s.scores[game] = list.slice(0, 5);
  save();
  if (isBest) toast("New personal best", `${g.label}: ${fmt(game, v)}`);
  const ch = incoming();
  if (ch && ch.game === game && !ch.won && beats(v, ch.v)) {
    setIncoming({ ...ch, won: true });
    toast(`You beat ${ch.who}`, `${fmt(game, v)} against ${fmt(game, ch.v)}.`); award("friend");
    dispatchEvent(new CustomEvent("dare", { detail: { who: ch.who } }));
  }
  const d = todayDare();
  if (d.game === game && !dailyDone() && d.ok(v)) { s.daily = { date: day(), done: true }; save(); toast("Daily dare done", d.text); award("daily"); }
  return isBest;
}

// Daily dare: one small goal per local day, picked from the date, so everyone gets the same one.
const DARES = [
  { game: "stroop", text: "Score 8 or more on Ink vs. word", ok: (v) => v >= 8 },
  { game: "reaction", text: "React in under 350 ms", ok: (v) => v < 350 },
  { game: "illusions", text: "Get 3 of 4 illusions right", ok: (v) => v >= 3 },
  { game: "quiz", text: "Get 7 of 10 right in the Myth Check", ok: (v) => v >= 7 },
  { game: "simon", text: "Reach round 5 in Simon says", ok: (v) => v >= 5 },
  { game: "aim", text: "Hit 12 targets in Target dash", ok: (v) => v >= 12 },
  { game: "hold", text: "Hold within 0.25 s of five seconds", ok: (v) => v <= 0.25 },
  { game: "still", text: "Stay still for 6 seconds", ok: (v) => v >= 6 },
  { game: "zoom", text: "Zoom 15 layers deep", ok: (v) => v >= 15 },
];
const todayDare = () => DARES[[...day()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % DARES.length];
const dailyDone = () => s.daily.date === day() && s.daily.done;
export const daily = () => { const d = todayDare(); return { text: d.text, done: dailyDone(), room: GAMES[d.game].room }; };
// Profile: kept only in this browser's localStorage. Nothing is sent anywhere.
export function setProfile(name, email) {
  const n = String(name).trim().slice(0, 16), e = String(email).trim().slice(0, 80);
  if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return "Enter an email like name@example.com, or leave it blank.";
  s.name = n || "You"; s.email = e; save();
  if (n) award("profile");
  return "";
}
export const setType = (t) => { s.btype = t; save(); };

// Myth Check: pick n claims at random, avoiding ones you have already seen until the pool runs out.
export function nextMyths(n, total) {
  const seen = Array.isArray(s.seen.myths) ? s.seen.myths.filter((i) => i < total) : [];
  let pool = [...Array(total).keys()].filter((i) => !seen.includes(i));
  let base = seen;
  if (pool.length < n) { pool = [...Array(total).keys()]; base = []; }
  const picked = shuffle(pool).slice(0, n);
  s.seen.myths = [...base, ...picked]; save();
  return picked;
}

// Challenge a friend: a link carries a game, a score and a name in the URL hash. No server involved.
const CH = "bored.ch";
export function incoming() { try { return JSON.parse(sessionStorage.getItem(CH) || "null"); } catch { return null; } }
function setIncoming(c) { try { sessionStorage.setItem(CH, JSON.stringify(c)); } catch { /* storage blocked */ } }
export function readChallenge() {
  const m = /^#c=(.+)$/.exec(location.hash);
  if (!m) return null;
  try { // a mangled link must never break the rest of the page
    const [game, v, who] = decodeURIComponent(m[1]).split("~");
    const val = Number(v);
    if (!Object.hasOwn(GAMES, game) || !Number.isFinite(val)) return null;
    const c = { game, v: val, who: String(who || "A friend").slice(0, 16) };
    setIncoming(c);
    history.replaceState(history.state, "", location.pathname + location.search);
    return c;
  } catch { return null; }
}
export const challengeLink = (game, v) => `${location.origin}${GAMES[game].room}#c=${encodeURIComponent([game, v, s.name].join("~"))}`;

// Share text with the phone's share sheet when there is one, otherwise copy it.
export async function share(text, copiedBody = "Paste it at someone.") {
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); toast("Copied", copiedBody); }
  } catch (e) { if (e?.name !== "AbortError") toast("Could not share", "Your browser said no."); }
}

export function setName(n) { s.name = String(n).trim().slice(0, 16) || "You"; save(); }

// HUD meter, animated with GSAP.
const view = { v: s.meter };
export function paint(instant) {
  const mv = document.getElementById("mv"), bar = document.getElementById("mbar");
  if (!mv) return;
  const to = () => { mv.textContent = Math.round(view.v); bar.style.transform = `scaleX(${view.v / 100})`; };
  if (instant) { gsap.killTweensOf(view); view.v = s.meter; to(); return; }
  gsap.to(view, { v: s.meter, duration: 0.6, ease: "power3.out", onUpdate: to });
}
export function drain(n = 1) {
  s.meter = Math.max(0, Math.min(100, s.meter - n));
  save(); paint();
  if (s.meter < 10) award("cured");
}
let sessionPlays = 0;
export function play() {
  s.plays++; drain(2);
  if (++sessionPlays === 12) dispatchEvent(new CustomEvent("enough")); // one gentle stop cue per visit
  const h = new Date().getHours();
  if (h >= 22 || h < 4) award("night");
  if (h >= 5 && h < 7) award("early");
}
export function visit(ns) {
  if (!PLAYABLE.includes(ns) || s.rooms.includes(ns)) return;
  s.rooms.push(ns);
  save();
  if (s.rooms.length === PLAYABLE.length) award("tour");
}
export function tick(secs) { s.secs += secs; save(); if (s.secs >= 600) award("hour"); }

export function toast(title, body) {
  const t = document.createElement("div");
  t.className = "toast";
  t.innerHTML = `<strong></strong><span></span>`;
  t.firstChild.textContent = title;
  t.lastChild.textContent = body;
  document.querySelector(".toasts").append(t);
  gsap.fromTo(t, { y: 40, autoAlpha: 0, rotation: -7 }, { y: 0, autoAlpha: 1, rotation: 0, duration: 0.6, ease: "back.out(1.9)" });
  gsap.to(t, { autoAlpha: 0, y: -10, rotation: 3, delay: 5.5, duration: 0.4, onComplete: () => t.remove() });
}
export function award(id) {
  if (s.trophies[id]) return;
  s.trophies[id] = Date.now();
  drain(8);
  toast("Trophy: " + TROPHIES[id][0], TROPHIES[id][1]);
  confetti(innerWidth - 150, innerHeight - 70);
  dispatchEvent(new CustomEvent("trophy"));
  if (Object.keys(s.trophies).length >= 10) award("ten");
}
