// Namespace -> init(container, delay) -> cleanup. Barba views call these (see main.js).
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import * as S from "../store.js";
import { animate } from "motion";
import { $, bag, magnet, reduced, sfx, confetti, spring, shuffle } from "../lib.js";
import { fidget, zoom } from "./poke.js";
import { mind, boredom, illusions, quiz } from "./think.js";
import { doodle, arcade } from "./make.js";
import { TAGLINES, FACTS, TYPES } from "../data.js";
import { challenge, roulette } from "./test.js";
import { jumpstart } from "./jump.js";

gsap.registerPlugin(SplitText);

// Name and optional email. Saved only in this browser (localStorage); nothing is sent anywhere.
const bindProfile = (el, b) => {
  const form = $("#profile", el);
  if (!form) return;
  const n = $("#p-name", el), m = $("#p-email", el), msg = $("#p-msg", el), s = S.get();
  n.value = s.name === "You" ? "" : s.name; m.value = s.email;
  b.on(form, "submit", (e) => {
    e.preventDefault();
    const err = S.setProfile(n.value, m.value);
    // Tie the message to the field, mark it invalid, and re-announce even if the text repeats.
    m.setAttribute("aria-describedby", "p-msg"); m.setAttribute("aria-invalid", err ? "true" : "false");
    msg.className = "result" + (err ? " err" : "");
    msg.textContent = "";
    setTimeout(() => { msg.textContent = err || "Saved on this device."; }, 50);
    if (err) { m.focus(); sfx.bad(); } else sfx.good();
  });
};

const home = (el, delay) => {
  const b = bag();
  const split = SplitText.create($("h1", el), { type: "chars" });
  const chars = split.chars;
  const sticks = [...el.querySelectorAll(".st")];
  if (!reduced()) {
    gsap.from(chars, { yPercent: 120, rotate: 10, autoAlpha: 0, stagger: 0.035, duration: 0.9, ease: "power4.out", delay });
    gsap.from(sticks, { scale: 0, rotate: -90, stagger: 0.1, duration: 0.9, ease: "back.out(2)", delay: delay + 0.3 });
    // Stickers bob forever (y, rotation) and shift sideways with the pointer (x): separate properties, no fight.
    sticks.forEach((s, i) => gsap.to(s, { y: i % 2 ? 16 : -16, duration: 2.2 + i * 0.35, ease: "sine.inOut", yoyo: true, repeat: -1, delay: delay + 1.2 }));
    const qx = sticks.map((s, i) => gsap.quickTo(s, "x", { duration: 0.9, ease: "power3" }));
    b.on(window, "pointermove", (e) => sticks.forEach((_, i) => qx[i]((e.clientX / innerWidth - 0.5) * (30 + i * 14) * (i % 2 ? -1 : 1))));
  }
  // Rest centres of the letters, measured once after the intro settles instead of on every pointer move.
  let pts = [];
  const measure = () => { pts = chars.map((c) => { const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2 - gsap.getProperty(c, "x") + scrollX, y: r.y + r.height / 2 - gsap.getProperty(c, "y") + scrollY }; }); };
  const mt = setTimeout(measure, (delay + 1.4) * 1000);
  b.add(() => clearTimeout(mt)); b.on(window, "resize", measure);
  // Letters flee the pointer, then spring home.
  b.on(window, "pointermove", (e) => {
    if (reduced()) return;
    if (!pts.length) return;
    for (const [i, c] of chars.entries()) {
      const dx = pts[i].x - scrollX - e.clientX, dy = pts[i].y - scrollY - e.clientY, d = Math.hypot(dx, dy) || 1;
      if (d < 150) {
        const f = (150 - d) / 150;
        c._away = true;
        gsap.to(c, { x: (dx / d) * f * 70, y: (dy / d) * f * 70, rotate: dx * f * 0.12, duration: 0.35, overwrite: "auto" });
      } else if (c._away) {
        c._away = false;
        gsap.to(c, { x: 0, y: 0, rotate: 0, duration: 1.1, ease: "elastic.out(1,0.35)", overwrite: "auto" });
      }
    }
  });
  el.querySelectorAll("[data-magnet]").forEach((d) => magnet(d, b));
  // Bored button: "Surprise me" picks a random room you can open.
  const surprise = $("#surprise", el);
  if (surprise) b.on(surprise, "click", () => {
    const open = S.PLAYABLE.filter((n) => n !== "zoom" || Object.keys(S.get().trophies).length >= 3);
    surprise.setAttribute("href", `/${open[(Math.random() * open.length) | 0]}.html`);
  });
  // Today's dare, the same for everyone that day.
  const dd = S.daily(), banner = $("#daily", el);
  if (banner) {
    banner.href = dd.room;
    banner.textContent = dd.done ? `Today's dare is done: ${dd.text}. Back tomorrow.` : `Today's dare: ${dd.text}.`;
    banner.classList.toggle("done", dd.done);
  }
  // A different tagline every visit.
  const tag = $("#tagline", el);
  if (tag) tag.textContent = TAGLINES[(Math.random() * TAGLINES.length) | 0];
  // Player card, with the boredom type if you know it.
  bindProfile(el, b);
  const pt = $("#p-type", el), type = S.get().btype;
  if (pt) pt.textContent = type && TYPES[type] ? `Your boredom type: ${TYPES[type].name}.` : "Not sure what kind of bored you are? Try the Boredom Type quiz.";
  // Random boredom fact, shuffled so "Another one" does not repeat.
  const facts = shuffle([...FACTS]); let fi = 0;
  const ft = $("#fact-text", el);
  if (ft) { ft.textContent = facts[0]; b.on($("#fact-next", el), "click", () => { fi = (fi + 1) % facts.length; ft.textContent = facts[fi]; sfx.tap(560); }); }
  // Trophy shelf: a random dozen, earned ones lit up.
  const shelf = $("#shelf", el);
  if (shelf) {
    const got = S.get().trophies;
    shuffle(Object.keys(S.TROPHIES)).slice(0, 12).forEach((id) => {
      const li = document.createElement("li");
      li.className = got[id] ? "on" : "";
      if (got[id]) li.textContent = S.TROPHIES[id][0];
      else { li.innerHTML = '<span aria-hidden="true">???</span><span class="sr">Locked trophy</span>'; }
      shelf.append(li);
    });
  }
  // Challenge a friend: link to your most recent best score.
  const mk = $("#mk-link", el);
  if (mk) b.on(mk, "click", () => {
    const runs = Object.entries(S.get().scores).filter(([, l]) => l.length).sort((a, c) => c[1][0].t - a[1][0].t);
    if (!runs.length) { S.toast("Nothing to send yet", "Play a game first, then come back."); sfx.bad(); return; }
    const [game, list] = runs[0];
    S.share(`Beat my ${S.GAMES[game].label} score of ${S.fmt(game, list[0].v)}: ${S.challengeLink(game, list[0].v)}`, "Challenge link copied.");
  });
  const top = $("#to-top", el);
  if (top) b.on(top, "click", () => scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" }));
  // Stickers are toys: click one to squash it, pop it and burst confetti.
  sticks.forEach((s) => b.on(s, "click", (e) => { sfx.pop(); S.drain(0.3); confetti(e.clientX, e.clientY); if (!reduced()) gsap.fromTo(s, { scale: 1.6 }, { scale: 1, duration: 0.9, ease: "elastic.out(1,0.35)", overwrite: "auto" }); }));
  return () => { b.end(); gsap.killTweensOf([...chars, ...sticks]); split.revert(); };
};

const trophies = (el) => {
  const b = bag();
  const s = S.get();
  const earned = Object.keys(s.trophies).length;
  const idx = s.rooms.length * 10 + earned * 15 + s.plays * 2 + s.streak * 5;
  const m = Math.floor(s.secs / 60);
  $("#idx", el).textContent = idx;
  $("#stats", el).innerHTML = [["Time here", m ? `${m} min` : `${s.secs} sec`], ["Rooms", `${s.rooms.length} of ${S.PLAYABLE.length}`], ["Trophies", `${earned} of ${Object.keys(S.TROPHIES).length}`], ["Plays", s.plays], ["Day streak", s.streak], ["Boredom left", Math.round(s.meter) + "%"]]
    .map(([k, v]) => `<div><b>${v}</b>${k}</div>`).join("");
  const list = $("#tlist", el);
  for (const [id, [name, how]] of Object.entries(S.TROPHIES)) {
    const li = document.createElement("li");
    const on = s.trophies[id];
    li.className = on ? "on reveal" : "reveal";
    if (on) b.on(li, "pointerenter", () => { if (!reduced()) animate(li, { rotate: [0, -4, 4, -2, 0] }, { duration: 0.5 }); sfx.tap(700); });
    li.innerHTML = "<strong></strong><span></span>";
    li.firstChild.textContent = on ? name : "Locked";
    li.lastChild.textContent = on ? how : "Keep poking around.";
    list.append(li);
  }
  b.on($("#share", el), "click", async () => {
    const cured = Math.round(100 - s.meter), blocks = Math.round(cured / 10);
    const text = `BORED? ${"█".repeat(blocks)}${"░".repeat(10 - blocks)} I cured ${cured}% of my boredom. ${earned} trophies, ${s.streak}-day streak. Beat me: ${location.origin}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); S.toast("Copied", "Paste it at someone."); }
    }
    catch { S.toast("Could not copy", "Your browser said no."); }
  });
  b.on($("#wipe", el), "click", () => { if (confirm("Wipe all trophies and stats?")) { S.reset(); try { localStorage.removeItem("bored.intro"); } catch { /* storage blocked */ } location.reload(); } });
  return () => b.end();
};

// Scoreboard: top 5 runs per game from the store, plus the name that goes on new runs.
const scores = (el) => {
  const b = bag();
  const s = S.get();
  $("#total", el).textContent = s.rooms.length * 10 + Object.keys(s.trophies).length * 15 + s.plays * 2 + s.streak * 5;
  bindProfile(el, b);
  const grid = $("#boards", el);
  for (const [id, g] of Object.entries(S.GAMES)) {
    const list = s.scores[id] || [];
    const card = document.createElement("div");
    card.className = "panel reveal board";
    const h = document.createElement("h2"); h.textContent = g.label; card.append(h);
    if (!list.length) {
      const p = document.createElement("p"); p.className = "note"; p.textContent = "No runs yet.";
      const a = document.createElement("a"); a.className = "btn ghost"; a.href = g.room; a.textContent = "Play it"; a.setAttribute("aria-label", `Play ${g.label}`);
      card.append(p, a);
    } else {
      const ol = document.createElement("ol");
      list.forEach((e, i) => {
        const li = document.createElement("li");
        if (i === 0) li.className = "top";
        li.innerHTML = "<b></b><span></span><em></em>";
        li.children[0].textContent = S.fmt(id, e.v);
        li.children[1].textContent = e.who + (e.note ? ` (${e.note})` : "");
        li.children[2].textContent = new Date(e.t).toLocaleDateString();
        ol.append(li);
      });
      const send = document.createElement("button");
      send.className = "btn ghost"; send.textContent = "Challenge a friend"; send.setAttribute("aria-label", `Challenge a friend: ${g.label}`);
      send.onclick = () => S.share(`Beat my ${g.label} score of ${S.fmt(id, list[0].v)}: ${S.challengeLink(id, list[0].v)}`, "Challenge link copied.");
      card.append(ol, send);
    }
    grid.append(card);
  }
  return () => b.end();
};

export const rooms = { home, jumpstart, fidget, mind, boredom, illusions, quiz, challenge, arcade, roulette, doodle, zoom, trophies, scores };
