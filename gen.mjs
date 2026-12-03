// Single source of truth for rooms. Stitches pages/<ns>.html fragments into full pages that share one shell
// (HUD, Rooms menu, curtain, toasts), fills the home doors, adds back and next/previous links,
// and writes src/rooms-meta.json for the JS side.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { MYTHS, TYPES } from "./src/data.js";

const GROUND = "#F6F0E2";
const ROOMS = [
  { ns: "jumpstart", title: "Jump-start", wing: "Reset", color: "#2EE6A0", span: 12, blurb: "A two minute reset: move, breathe, look, get curious, make a tiny plan. With the honest research behind it." },
  { ns: "fidget", title: "Fidget Lab", wing: "Poke", color: "#FF4FA8", span: 6, blurb: "Pop a sheet of bubbles, spray gravity, fling blobs around." },
  { ns: "mind", title: "Mind Tricks", wing: "Think", color: "#2FC4FF", span: 3, blurb: "Your brain versus a color word." },
  { ns: "boredom", title: "Boredom Type", wing: "Think", color: "#FF7A1A", span: 3, blurb: "Ten questions to find out what kind of bored you are." },
  { ns: "illusions", title: "Illusions", wing: "Think", color: "#A98BFF", span: 3, blurb: "Four things your eyes get wrong." },
  { ns: "quiz", title: "Myth Check", wing: "Think", color: "#2EE6A0", span: 3, blurb: "Real or myth? 48 claims, ten at a time, always shuffled." },
  { ns: "challenge", title: "Challenges", wing: "Test", color: "#FF4FA8", span: 6, blurb: "Hold. React. Resist. Then do absolutely nothing." },
  { ns: "arcade", title: "Arcade", wing: "Play", color: "#2FC4FF", span: 5, blurb: "Simon says and a twenty second target dash." },
  { ns: "roulette", title: "Roulette", wing: "Play", color: "#FF7A1A", span: 3, blurb: "Spin for a dare from fifty. Install some fun." },
  { ns: "doodle", title: "Doodle Pad", wing: "Make", color: "#2EE6A0", span: 4, blurb: "A random prompt, a blank page, and no judging." },
  { ns: "zoom", title: "The Zoom", wing: "Poke", color: "#A98BFF", span: 12, blurb: "There is no bottom. Go and check.", unlock: 3 },
];
const EXTRA = [{ ns: "home", title: "Bored?", color: GROUND }, { ns: "trophies", title: "Trophies", color: "#FF7A1A" }, { ns: "scores", title: "Scoreboard", color: "#2FC4FF" }];
const file = (ns) => (ns === "home" ? "index.html" : `${ns}.html`);
const pageUrl = (ns) => (ns === "home" ? "/" : `/${ns}.html`);
const lockAttr = (r) => (r.unlock ? ` data-unlock="${r.unlock}"` : "");

const doors = ROOMS.map((r) => `<a class="door reveal" style="--c:${r.color};--span:${r.span}" href="${pageUrl(r.ns)}" data-magnet data-ns="${r.ns}"${lockAttr(r)}>
  <span class="chip">${r.wing}</span><h2>${r.title}</h2><p>${r.blurb}</p>${r.unlock ? `<span class="lock" hidden>Locked. Earn ${r.unlock} trophies first.</span>` : ""}
</a>`).join("\n");

const menu = [...ROOMS, { ns: "trophies", title: "Trophies", color: "#FF7A1A" }, { ns: "scores", title: "Scoreboard", color: "#2FC4FF" }]
  .map((r) => `<a href="${pageUrl(r.ns)}" data-ns="${r.ns}" style="--c:${r.color}"${lockAttr(r)}>${r.title}</a>`).join("");

// Back link on every inner page; previous and next rooms at the bottom of each room.
const back = `<a class="back" href="/">Back home</a>`;
const pager = (ns) => {
  const i = ROOMS.findIndex((r) => r.ns === ns);
  if (i < 0) return "";
  const p = ROOMS[(i + ROOMS.length - 1) % ROOMS.length], n = ROOMS[(i + 1) % ROOMS.length];
  return `<nav class="pager" aria-label="More rooms"><a href="${pageUrl(p.ns)}"${lockAttr(p)}>&larr; ${p.title}</a><a href="/">All rooms</a><a href="${pageUrl(n.ns)}"${lockAttr(n)}>${n.title} &rarr;</a></nav>`;
};

// Every page gets its own title and description (search results, tabs, share previews).
const TITLE = { home: "BORED? Mini games and a bored button for when you're bored", trophies: "Trophies | BORED?", scores: "Scoreboard and profile | BORED?", ...Object.fromEntries(ROOMS.map((r) => [r.ns, `${r.title} | BORED?`])) };
const DESC = { home: "A playful site for bored people: fidget toys, a boredom type quiz, optical illusions, a shuffled myth check, arcade games, a doodle pad and challenges you can send to friends.", trophies: "Every trophy you can earn on BORED? and how to get it.", scores: "Your best runs and your profile on BORED?, saved on your own device.", ...Object.fromEntries(ROOMS.map((r) => [r.ns, r.blurb])) };

// Real text in the shipped HTML (not only in JavaScript) for the two pages whose content lives in data.js.
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const about = (ns) => {
  if (ns === "quiz") return `<section class="about"><h2>The claims</h2><p>Every round draws ten from these ${MYTHS.length}. Here is the full list with the truth.</p><details><summary>See all ${MYTHS.length} claims and answers</summary><ul>${MYTHS.map(([c, t, f]) => `<li><b>${esc(c)}</b> ${t ? "True" : "False"}. ${esc(f)}</li>`).join("")}</ul></details></section>`;
  if (ns === "boredom") return `<section class="about"><h2>The five boredom types</h2><dl>${Object.values(TYPES).map((t) => `<dt>${esc(t.name)}</dt><dd>${esc(t.tagline)} ${esc(t.blurb)}</dd>`).join("")}</dl></section>`;
  return "";
};

// Set SITE_URL (no trailing slash) at build time for absolute canonical/og URLs and the sitemap. ponytail: placeholder until a domain exists.
const SITE = (process.env.SITE_URL || "").replace(/\/$/, "");
const abs = (p) => (SITE || "") + p;
// Optional visitor counter. Set GC_CODE (your GoatCounter site code) at build time to switch it on; unset = no counter, no extra requests.
const GC = process.env.GC_CODE || "";
const counter = GC ? `<script data-goatcounter="https://${GC}.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>\n` : "";
const shell = (ns, body) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE[ns]}</title>
<meta name="description" content="${DESC[ns]}">
<meta property="og:type" content="website">
<meta property="og:title" content="${TITLE[ns]}">
<meta property="og:description" content="${DESC[ns]}">
<meta property="og:site_name" content="BORED?">
<meta property="og:image" content="${abs("/og.png")}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="You're bored. Good. Eleven rooms, a boredom quiz and a meter that drops as you play.">
${SITE ? `<link rel="canonical" href="${SITE}${pageUrl(ns)}">\n<meta property="og:url" content="${SITE}${pageUrl(ns)}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${abs("/og.png")}">
<meta name="theme-color" content="#F6F0E2">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${counter}</head>
<body data-ns="${ns}">
<a class="skip" href="#main">Skip to content</a>
<noscript><p style="padding:5rem 1rem 0;text-align:center;font:700 1.2rem system-ui">BORED? needs JavaScript to play. Please turn it on, or read the text on each page.</p></noscript>
<header class="hud">
  <a class="logo" href="/" id="logo">BORED?</a>
  <div class="meter" role="group" aria-label="Boredom meter. Play to lower it, idle and it creeps back up." title="Play to lower it. Idle and it creeps back up."><span>Boredom</span><b id="mv">100</b><i><u id="mbar"></u></i></div>
  <button class="menu-btn snd" id="snd" aria-pressed="true">Sound</button>
  <button class="menu-btn" id="menu-btn" aria-expanded="false" aria-controls="menu">Rooms</button>
</header>
<nav class="menu" id="menu" aria-label="Rooms" hidden>${menu}</nav>
<div class="curtain" aria-hidden="true"><span id="ctitle"></span><small id="cquip"></small></div>
<div class="toasts" aria-live="polite"></div>
<main id="main" data-barba="wrapper">
<div data-barba="container" data-barba-namespace="${ns}">
${ns === "home" ? "" : back}
${body}
${about(ns)}
${pager(ns)}
</div>
</main>
<script type="module" src="/src/main.js"></script>
</body>
</html>
`;

const all = [{ ns: "home" }, ...ROOMS, { ns: "trophies" }, { ns: "scores" }];
for (const { ns } of all) {
  let body = readFileSync(`pages/${ns}.html`, "utf8");
  if (ns === "home") body = body.replace("<!--DOORS-->", doors);
  if (ns === "home" && GC) body = body.replace("Your scores, name and email stay on this device.", "Your scores, name and email stay on this device. We only count page visits, with no cookies and nothing personal.");
  writeFileSync(file(ns), shell(ns, body));
}
writeFileSync("src/rooms-meta.json", JSON.stringify(Object.fromEntries([...EXTRA, ...ROOMS].map((r) => [r.ns, { title: r.title, color: r.color }])), null, 1));
writeFileSync("vite.config.js", `export default { build: { rollupOptions: { input: [${all.map((r) => `"${file(r.ns)}"`).join(", ")}] } } };\n`);
// A plain 404 and robots.txt for the host (no domain is known yet, so no sitemap or canonical links).
mkdirSync("public", { recursive: true });
writeFileSync("public/404.html", `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found | BORED?</title><link rel="icon" href="/favicon.svg" type="image/svg+xml"></head><body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:1rem;text-align:center;background:#F6F0E2;color:#1B1F3B;font:700 1.3rem system-ui"><h1 style="font-size:3rem;margin:0">Nothing here.</h1><p>That page wandered off. Funny, you were bored already.</p><p><a href="/" style="color:#1B1F3B">Back to the fun</a></p></body></html>\n`);
writeFileSync("public/robots.txt", `User-agent: *\nAllow: /\n${SITE ? `\nSitemap: ${SITE}/sitemap.xml\n` : ""}`);
if (SITE) writeFileSync("public/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${all.map((r) => `<url><loc>${SITE}${pageUrl(r.ns)}</loc></url>`).join("\n")}\n</urlset>\n`);
else console.warn("SITE_URL not set: no sitemap or canonical links. Run SITE_URL=https://yourdomain npm run build");
console.log("generated", all.map((r) => file(r.ns)).join(", "));
