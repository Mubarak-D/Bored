// Jump-start: a guided two minute reset. Move, sigh, look, spark, commit. Ratings stay on this device.
import * as S from "../store.js";
import { $, bag, sfx, reduced, pick } from "../lib.js";
import { MYTHS } from "../data.js";

// Step order is our own inference from separate studies, not a tested routine (see the evidence on the page).
const STEPS = [
  { t: "Move", s: 40, i: "Stand up if you can and march on the spot, or walk around. Swing your arms. Stop if you feel dizzy." },
  { t: "Sigh", s: 30, i: "Breathe in through your nose, take a second short sip of air, then let a long slow breath out. Keep going.", breath: true },
  { t: "Look far", s: 15, i: "Look out of a window or at the farthest thing you can see. Find three details you never noticed." },
  { t: "Spark", s: 0, i: "Real or myth? Pick one, then see." },
  { t: "Commit", s: 0, i: "Finish the sentence. When this ends, I will ... for 2 minutes." },
];

export const jumpstart = (el) => {
  const b = bag();
  const timers = new Set();
  const stop = () => { timers.forEach(clearInterval); timers.clear(); };
  b.add(stop);
  let step = -1, left = 0, total = 0, b0 = 5, done = false;

  const pre = $("#js-pre", el), run = $("#js-run", el), end = $("#js-end", el);
  const b0i = $("#js-b0", el), b1i = $("#js-b1", el), b0o = $("#js-b0o", el), b1o = $("#js-b1o", el);
  b.on(b0i, "input", () => (b0o.textContent = b0i.value));
  b.on(b1i, "input", () => (b1o.textContent = b1i.value));
  const bar = $("#js-bar", el), time = $("#js-time", el), extra = $("#js-extra", el), breath = $("#js-breath", el);
  const skip = $("#js-skip", el), next = $("#js-next", el);

  const show = (n) => {
    stop(); step = n;
    if (step >= STEPS.length) return finish();
    const st = STEPS[step];
    $("#js-n", el).textContent = `Step ${step + 1} of ${STEPS.length}`;
    $("#js-t", el).textContent = st.t;
    $("#js-i", el).textContent = st.i;
    extra.textContent = ""; bar.style.scale = "0 1";
    breath.hidden = !st.breath; breath.classList.toggle("still", reduced());
    total = left = st.s; time.textContent = st.s ? `${left} s` : "";
    skip.hidden = false; next.hidden = !!st.s; next.textContent = step === STEPS.length - 1 ? "Finish" : "Next";
    if (st.t === "Spark") spark();
    if (st.t === "Commit") commit();
    if (st.s) {
      const t = setInterval(() => {
        left--; time.textContent = `${Math.max(left, 0)} s`; bar.style.scale = `${1 - left / total} 1`;
        if (left <= 0) { sfx.tap(520); show(step + 1); }
      }, 1000);
      timers.add(t);
    }
    sfx.tap(440 + step * 60);
    $("#js-t", el).focus({ preventScroll: true });
  };

  const spark = () => {
    const [claim, truth, fact] = pick(MYTHS);
    const p = document.createElement("p"); p.className = "note"; p.textContent = claim;
    const row = document.createElement("div"); row.className = "row";
    const out = document.createElement("p"); out.className = "result"; out.setAttribute("aria-live", "polite");
    ["Real", "Myth"].forEach((lbl, k) => {
      const x = document.createElement("button"); x.className = "btn ghost"; x.textContent = lbl;
      x.onclick = () => {
        const right = (k === 0) === !!truth;
        out.textContent = `${right ? "Yes." : "Not quite."} ${truth ? "That is true." : "That is a myth."} ${fact}`;
        row.querySelectorAll("button").forEach((y) => (y.disabled = true)); next.hidden = false;
        right ? sfx.good() : sfx.bad();
      };
      row.append(x);
    });
    extra.append(p, row, out);
  };

  const commit = () => {
    const l = document.createElement("label"); l.className = "note"; l.htmlFor = "js-plan"; l.textContent = "I will (it stays on this screen, nothing is saved or sent):";
    const inp = document.createElement("input"); inp.id = "js-plan"; inp.type = "text"; inp.maxLength = 60; inp.placeholder = "stretch, doodle, text a friend";
    inp.className = "field"; extra.append(l, inp); next.hidden = false;
  };

  const finish = () => {
    run.hidden = true; end.hidden = false; $("#js-et", el).focus({ preventScroll: true });
    b1i.value = b0; b1o.textContent = b0;
    if (!done) { done = true; S.award("reset"); S.play(); S.drain(4); sfx.good(); }
  };

  b.on($("#js-go", el), "click", () => { b0 = +b0i.value; pre.hidden = true; run.hidden = false; show(0); });
  b.on(skip, "click", () => show(step + 1));
  b.on(next, "click", () => show(step + 1));
  b.on($("#js-save", el), "click", () => {
    const d = +b1i.value - b0;
    $("#js-res", el).textContent = d < 0 ? `You went from ${b0} to ${b1i.value}. That is ${-d} lower.` : d === 0 ? `Still ${b0}. That happens. Try a different move next time.` : `You went from ${b0} to ${b1i.value}. Sometimes it goes up. Come back when you feel like it.`;
    $("#js-save", el).hidden = true; b1i.disabled = true;
    ["#js-stop", "#js-play", "#js-again"].forEach((q) => ($(q, el).hidden = false));
    $("#js-stop", el).focus({ preventScroll: true });
  });
  b.on($("#js-again", el), "click", () => { end.hidden = true; pre.hidden = false; b1i.disabled = false; $("#js-save", el).hidden = false; ["#js-stop", "#js-play", "#js-again"].forEach((q) => ($(q, el).hidden = true)); $("#js-res", el).textContent = ""; });

  // Quiet minute: sixty seconds of nothing. Ends with one soft tone.
  const qt = $("#qm-t", el), qg = $("#qm-go", el), qm = $("#qm-msg", el);
  b.on(qg, "click", () => {
    stop(); let q = 60; qg.disabled = true; qm.textContent = ""; qt.textContent = q;
    const t = setInterval(() => {
      qt.textContent = --q;
      if (q <= 0) { stop(); qg.disabled = false; qg.textContent = "Again"; qm.textContent = "Done. Welcome back."; S.award("quiet"); S.play(); sfx.good(); }
    }, 1000);
    timers.add(t);
  });

  // Feel ten seconds: how far off is your inner clock?
  const tg = $("#tc-go", el), tm = $("#tc-msg", el); let t0 = 0;
  b.on(tg, "click", () => {
    if (!t0) { t0 = performance.now(); tg.textContent = "Stop"; tm.textContent = "Counting..."; return; }
    const s = (performance.now() - t0) / 1000; t0 = 0; tg.textContent = "Again";
    const d = s - 10;
    tm.textContent = `You stopped at ${s.toFixed(1)} seconds. ${Math.abs(d) < 0.5 ? "Very close." : d < 0 ? `${(-d).toFixed(1)} seconds early.` : `${d.toFixed(1)} seconds late.`}`;
    S.play();
  });
  if (location.hash === "#quiet") $("#quiet", el).scrollIntoView({ block: "center" });
  return () => b.end();
};
