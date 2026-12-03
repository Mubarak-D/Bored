// Think wing: Mind Tricks, Illusions, Memory Quiz.
import { pic } from "../pics.js";
import { animate } from "motion";
import * as S from "../store.js";
import { $, bag, sfx, pick, reduced, shuffle, spring } from "../lib.js";
import { MYTHS, BQ, TYPES, BQ_NOTE } from "../data.js";
import meta from "../rooms-meta.json";

export const mind = (el) => {
  const b = bag();
  // Stroop: tap the ink color, not the word.
  const C = [["PINK", "#E0156E"], ["BLUE", "#1E6BFF"], ["GREEN", "#0E9F5B"], ["ORANGE", "#D95F00"]];
  const word = $("#s-word", el), btns = $("#s-btns", el), note = $("#s-note", el), start = $("#s-start", el);
  let round = 0, streak = 0, best = 0, right = 0, ink, t0, total = 0;
  C.forEach(([name]) => {
    const x = document.createElement("button");
    x.className = "btn"; x.textContent = name; x.dataset.n = name; x.disabled = true;
    btns.append(x);
  });
  const next = () => {
    if (round === 10) return finish();
    round++; $("#s-round", el).textContent = round;
    const w = pick(C); ink = pick(C.filter((c) => c !== w || Math.random() < 0.15));
    word.textContent = w[0]; word.style.color = ink[1]; t0 = performance.now();
    if (!reduced()) animate(word, { scale: [0.55, 1], rotate: [-5, 0] }, spring);
  };
  const finish = () => {
    btns.querySelectorAll("button").forEach((x) => (x.disabled = true));
    word.style.color = ""; word.textContent = `${right}/10`;
    note.textContent = `Average ${Math.round(total / 10)} ms. Best streak ${best}.`;
    start.hidden = false; start.textContent = "Again"; S.play();
    S.score("stroop", right, `${Math.round(total / 10)} ms avg`);
    if (right === 10) S.award("perfect");
  };
  b.on(start, "click", () => {
    round = streak = best = right = total = 0; start.hidden = true; note.textContent = "Tap the ink color.";
    $("#s-streak", el).textContent = 0;
    btns.querySelectorAll("button").forEach((x) => (x.disabled = false)); next();
  });
  b.on(btns, "click", (e) => {
    const x = e.target.closest("button"); if (!x || x.disabled) return;
    total += performance.now() - t0;
    if (x.dataset.n === ink[0]) {
      right++; best = Math.max(best, ++streak);
      if (streak >= 5) S.award("stroop");
      sfx.good();
    } else { streak = 0; sfx.bad(); if (!reduced()) animate(word, { x: [0, -14, 14, -8, 0] }, { duration: 0.3 }); }
    $("#s-streak", el).textContent = streak; S.drain(0.5); next();
  });

  // Mind reader: the old "grey elephant in Denmark" trick.
  const text = $("#r-text", el), nb = $("#r-next", el), row = nb.parentElement;
  const steps = ["Pick a number from 1 to 10.", "Multiply it by 9.", "If you now have two digits, add them together.", "Subtract 5.",
    "Turn that number into a letter: 1 is A, 2 is B, 3 is C, and so on.", "Think of a country that starts with your letter.",
    "Take the second letter of that country. Think of an animal that starts with it.", "Think of the color of that animal."];
  let i = -1;
  b.on(nb, "click", () => {
    i++;
    sfx.tap(420 + i * 40);
    if (!reduced()) animate(text, { x: [50, 0], rotate: [2.5, 0], opacity: [0, 1] }, spring);
    if (i < steps.length) { text.textContent = steps[i]; nb.textContent = i === steps.length - 1 ? "Done" : "Next"; }
    else if (i === steps.length) {
      text.textContent = "A grey elephant in Denmark.";
      nb.hidden = true;
      for (const [t, r] of [["Yes, scary", "Told you. I read minds for free."], ["No", "Your pupils say otherwise."]]) {
        const x = document.createElement("button"); x.className = "btn ghost"; x.textContent = t;
        x.onclick = () => { text.textContent = r; row.innerHTML = ""; sfx.good(); S.award("mind"); S.play(); };
        row.append(x);
      }
    }
  });
  return () => b.end();
};

// Illusions: each panel asks a question, the player chooses, and gets told right or wrong plus the reveal.
// Panels carry data-key, data-ans (the truth) and data-why (the explanation).
export const illusions = (el) => {
  const b = bag();
  const results = new Map(), reveals = {}, hides = {};
  const panels = [...el.querySelectorAll(".panel[data-key]")];
  const again = $("#il-again", el);
  const paint = () => { $("#il-score", el).textContent = [...results.values()].filter(Boolean).length; $("#il-done", el).textContent = results.size; };
  const answer = (panel, choice) => {
    const key = panel.dataset.key;
    if (results.has(key)) return;
    const ok = choice === panel.dataset.ans;
    results.set(key, ok);
    const v = $(".verdict", panel);
    v.hidden = false; v.className = "verdict " + (ok ? "right" : "wrong");
    v.textContent = (ok ? "Right! " : "Wrong. ") + panel.dataset.why;
    panel.querySelectorAll("[data-choice]").forEach((x) => {
      x.disabled = true;
      if (x.dataset.choice === panel.dataset.ans) x.classList.add("truth");
      else if (x.dataset.choice === choice) x.classList.add("miss");
    });
    reveals[key]?.();
    ok ? sfx.good() : sfx.bad(); S.drain(1); paint();
    if (results.size === panels.length) {
      const right = [...results.values()].filter(Boolean).length;
      S.score("illusions", right); S.award("eyes"); if (right === panels.length) S.award("eagle"); S.play();
      again.hidden = false;
    }
  };
  const reset = () => {
    results.clear(); again.hidden = true;
    panels.forEach((p) => {
      $(".verdict", p).hidden = true;
      p.querySelectorAll("[data-choice]").forEach((x) => { x.disabled = false; x.classList.remove("truth", "miss"); });
      hides[p.dataset.key]?.();
    });
    paint();
  };
  b.on(el, "click", (e) => { const x = e.target.closest("[data-choice]"); if (x) answer(x.closest(".panel"), x.dataset.choice); });
  b.on(again, "click", reset);
  const div = (cls, parent) => { const d = document.createElement("div"); d.className = cls; parent?.append(d); return d; };

  // Muller-Lyer: two equal lines, one with outward fins and one with inward fins.
  const ml = div("ml", $("#ml", el));
  [[34, true], [100, false]].forEach(([top, outward]) => {
    div("line", ml).style.top = top + "px";
    for (const side of ["left", "right"]) for (const sign of [-1, 1]) {
      const fin = div("fin", ml);
      fin.style[side] = "34px"; fin.style.top = top + "px";
      fin.style.transformOrigin = side === "left" ? "0 50%" : "100% 50%";
      fin.style.transform = `rotate(${(outward ? 180 : 0) + sign * 35}deg)`;
    }
  });
  reveals.ml = () => ml.classList.add("on"); hides.ml = () => ml.classList.remove("on");

  // Ebbinghaus: same middle circle, big neighbors versus small neighbors. Scaled to fit narrow screens.
  const ebHost = $("#eb", el), ebBox = div("eb", null);
  ebBox.style.cssText = "width:420px;height:190px;transform-origin:top left";
  const circle = (cls, x, y, size, parent) => { const c = document.createElement("i"); c.className = cls; c.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`; parent.append(c); };
  [[105, 70, 6, "#A98BFF"], [315, 16, 6, "#2FC4FF"]].forEach(([cx, ring, count, color], gi) => {
    const sr = gi === 0 ? 70 : 18, dist = gi === 0 ? 63 : 34;
    for (let k = 0; k < count; k++) { const a = (k / count) * Math.PI * 2; circle("", cx + Math.cos(a) * dist, 95 + Math.sin(a) * dist, sr, ebBox); ebBox.lastChild.style.background = color; }
    circle("mid", cx, 95, 44, ebBox); circle("ring", cx, 95, 56, ebBox);
  });
  const ebWrap = document.createElement("div");
  ebWrap.append(ebBox); ebHost.append(ebWrap);
  const ebFit = () => { const k = Math.min(1, (ebHost.clientWidth - 32) / 420); ebBox.style.transform = `scale(${k})`; ebWrap.style.cssText = `width:${420 * k}px;height:${190 * k}px;overflow:hidden`; };
  ebFit(); b.on(window, "resize", ebFit);
  reveals.eb = () => ebBox.classList.add("on"); hides.eb = () => ebBox.classList.remove("on");

  // Cafe wall: straight lines that look slanted until the tiles line up.
  const cw = div("cw", $("#cw", el)), rows = [];
  for (let k = 0; k < 6; k++) rows.push(div("", cw));
  const slider = $("#cw-r", el);
  const setOff = () => { rows.forEach((r, k) => r.style.setProperty("--o", (k % 2 ? +slider.value : 0) + "px")); };
  setOff();
  b.on(slider, "input", setOff); // the slider is just a toy for after you answer

  // Hermann grid: gray ghost dots at the crossings, until the gaps get a color.
  const hg = div("hg", $("#hg", el));
  for (let k = 0; k < 25; k++) hg.append(document.createElement("i"));
  reveals.hg = () => hg.classList.add("on"); hides.hg = () => hg.classList.remove("on");
  return () => b.end();
};

// Boredom type quiz: questions and answers are shuffled, each answer votes for one of five types.
export const boredom = (el) => {
  const b = bag();
  const panel = $("#bq", el), res = $("#bq-res", el), qEl = $("#bq-q", el), opts = $("#bq-opts", el);
  let qs = shuffle([...BQ]), i = 0, tally = {};
  const show = () => {
    $("#bq-n", el).textContent = i + 1; $("#bq-t", el).textContent = qs.length; qEl.textContent = qs[i].q; opts.innerHTML = "";
    shuffle([...qs[i].a]).forEach((o) => { const x = document.createElement("button"); x.className = "btn opt"; x.textContent = o.t; x.dataset.k = o.k; opts.append(x); });
    if (!reduced()) animate(panel, { x: [40, 0], opacity: [0, 1] }, spring);
    qEl.tabIndex = -1; qEl.focus({ preventScroll: true }); // the answer you just clicked was removed, so keep keyboard focus here
  };
  const el2 = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const finish = () => {
    const top = Object.entries(tally).sort((a, c) => c[1] - a[1])[0][0], T = TYPES[top];
    S.setType(top); S.award("know"); S.play(); sfx.good();
    panel.hidden = true; res.hidden = false; res.innerHTML = "";
    res.append(el2("p", "note", "Your boredom type"), el2("h2", "", T.name), el2("p", "big", T.tagline), el2("p", "", T.blurb));
    const row = el2("div", "btnrow"); row.append(el2("span", "note", "Try these rooms:"));
    T.cure.forEach((slug) => { const a = el2("a", "btn", meta[slug].title); a.href = `/${slug}.html`; if (slug === "zoom") a.dataset.unlock = "3"; row.append(a); });
    res.append(row, el2("p", "note", `Offline idea: ${T.tip}`));
    const ol = el2("ul", "mix");
    Object.entries(tally).sort((a, c) => c[1] - a[1]).forEach(([k, n]) => ol.append(el2("li", "", `${TYPES[k].name}: ${n} of ${qs.length}`)));
    res.append(ol, el2("p", "note", BQ_NOTE));
    const acts = el2("div", "btnrow"), again = el2("button", "btn ghost", "Retake"), share = el2("button", "btn", "Share my type");
    share.onclick = () => S.share(`I am ${T.name} on BORED? ${T.tagline} Find your boredom type: ${location.origin}/boredom.html`, "Copied. Paste it at someone.");
    again.onclick = () => { qs = shuffle([...BQ]); i = 0; tally = {}; res.hidden = true; panel.hidden = false; show(); };
    acts.append(share, again); res.append(acts);
    if (!reduced()) animate(res, { y: [30, 0], opacity: [0, 1] }, spring);
    const rh = res.querySelector("h2"); rh.tabIndex = -1; rh.focus({ preventScroll: true });
  };
  b.on(opts, "click", (e) => {
    const x = e.target.closest("button"); if (!x) return;
    tally[x.dataset.k] = (tally[x.dataset.k] || 0) + 1; sfx.tap(480 + i * 30); S.drain(0.4);
    if (++i >= qs.length) finish(); else show();
  });
  show();
  return () => b.end();
};

// Myth Check: a fresh random round of claims from the pool each time (see data.js).
let QS = [];
export const quiz = (el) => {
  const b = bag();
  let i = 0, score = 0, locked = false, run = 0, guess = null, certain = 0, certainRight = 0;
  // Each round: ten claims drawn at random, skipping ones you have seen until the pool is used up.
  const round = () => { QS = S.nextMyths(10, MYTHS.length).map((n) => MYTHS[n]); $("#q-t", el).textContent = QS.length; };
  round();
  const conf = $("#q-conf", el), qpic = $("#q-pic", el);
  const text = $("#q-text", el), fact = $("#q-fact", el), next = $("#q-next", el), btns = $("#q-btns", el);
  const show = () => {
    locked = false; guess = null; conf.hidden = true; qpic.hidden = true; qpic.innerHTML = ""; fact.textContent = ""; next.hidden = true; btns.hidden = false;
    [...btns.children].forEach((x) => x.classList.remove("truth", "miss"));
    $("#q-n", el).textContent = i + 1; $("#q-s", el).textContent = score; text.textContent = QS[i][0];
    if (!reduced()) animate($("#quiz", el), { rotateX: [-75, 0], opacity: [0, 1], transformPerspective: 900 }, { type: "spring", stiffness: 160, damping: 16 });
  };
  const end = () => {
    btns.hidden = true; next.hidden = false; next.textContent = "Play again";
    text.textContent = `${score} of ${QS.length} right.`;
    fact.textContent = (score >= 8 ? "Sharp memory. Suspiciously sharp." : score >= 5 ? "Not bad. The universe is a little blurry." : "Welcome to the other timeline.") + (certain ? ` When you said Certain, you were right ${certainRight} of ${certain} times.` : "");
    S.score("quiz", score); S.award("memory"); if (score >= 8) S.award("sharp"); S.play();
  };
  // Step one: commit to a guess. Step two: say how sure you are. Then the answer lands.
  b.on(btns, "click", (e) => {
    const x = e.target.closest("button"); if (!x || locked || guess) return;
    guess = x; btns.hidden = true; conf.hidden = false; sfx.tap(520);
    conf.querySelector("button").focus({ preventScroll: true });
  });
  b.on(conf, "click", (e) => {
    const c = e.target.closest("button"); if (!c || locked || !guess) return;
    locked = true; conf.hidden = true; btns.hidden = false;
    const x = guess;
    const ok = (x.dataset.a === "1") === QS[i][1];
    if (c.dataset.c === "2") { certain++; if (ok) certainRight++; }
    if (ok) { score++; if (++run >= 8) S.award("mythstreak"); } else run = 0;
    // Show what you picked and what was true.
    [...btns.children].forEach((y) => { if ((y.dataset.a === "1") === QS[i][1]) y.classList.add("truth"); });
    if (!ok) x.classList.add("miss");
    $("#q-s", el).textContent = score; ok ? sfx.good() : sfx.bad(); S.drain(0.6);
    const p = pic(QS[i][0]); // a drawing of the truth, only after you have answered
    if (p) { qpic.innerHTML = p.svg; qpic.hidden = false; if (!reduced()) animate(qpic, { opacity: [0, 1], scale: [0.92, 1] }, spring); }
    fact.textContent = (ok ? "Right. " : "Not quite. ") + (c.dataset.c === "2" && !ok ? "You were certain, which is the fun part. " : "") + QS[i][2];
    if (!reduced()) animate(fact, { y: [14, 0], opacity: [0, 1] }, spring);
    next.textContent = i === QS.length - 1 ? "See score" : "Next"; next.hidden = false;
  });
  b.on(next, "click", () => {
    if (btns.hidden) { i = 0; score = 0; run = 0; certain = 0; certainRight = 0; round(); show(); return; }
    i++; if (i >= QS.length) end(); else show();
  });
  show();
  return () => b.end();
};
