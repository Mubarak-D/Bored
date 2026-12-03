// Bigger Fish mode for The Zoom: every creature sits in the mouth of the next one. Hand-drawn SVG, loops forever.
const MX = 52, MY = 6, R = 5; // where the smaller creature sits (in the bigger one's coordinates) and how much bigger each is
const INK = "#1B1F3B";
const eye = (x = 26, y = -24, r = 11) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r * 0.3}" cy="${y}" r="${r * 0.45}" fill="${INK}"/>`;
const teeth = (n) => `<g fill="#fff">${Array.from({ length: n }, (_, i) => { const t = (i + 0.7) / (n + 0.4), x = 80 - 54 * t; return `<path d="M${x} ${-22 + 28 * t}l-3 8l-5 -3z"/><path d="M${x} ${32 - 26 * t}l-3 -8l-5 3z"/>`; }).join("")}</g>`;
// One shared silhouette with an open mouth; colour and extras make each creature.
const fish = (body, mouth, extra = "", behind = "", t = 3, look = eye()) =>
  `${behind}<path d="M80 -22L26 6L80 32Z" fill="${mouth}"/><path d="M80 -22C50 -64 -30 -64 -56 -18L-80 -42C-70 -12 -70 14 -80 44L-56 22C-30 64 50 66 80 32L26 6Z" fill="${body}"/>${extra}${teeth(t)}${look}`;

const FISH = [
  ["A plankton", "tiny, and very confident", fish("#2EE6A0", "#0F6B55", `<circle cx="-14" cy="8" r="9" fill="#FFD60A"/>`, `<path d="M-10 -48Q-30 -90 -52 -78M8 -48Q10 -88 34 -82" fill="none"/>`, 0)],
  ["A shrimp", "had plankton for lunch", fish("#FF7A1A", "#8A2E10", `<path d="M-36 -30Q-24 4 -36 36M-12 -42Q2 4 -12 46M12 -42Q24 -18 20 -4" fill="none"/>`, `<path d="M40 -40Q10 -96 -76 -76M48 -36Q40 -90 -20 -94" fill="none"/>`, 1)],
  ["A sardine", "thinks shrimp is a snack", fish("#2FC4FF", "#0B4F7A", `<path d="M-54 4Q-20 -10 14 6" fill="none" stroke-width="8"/>`, "", 2)],
  ["A goldfish", "outgrew the bowl", fish("#FFD60A", "#9A5A00", `<path d="M-30 -20q12 10 0 20q12 10 0 20M-8 -20q12 10 0 20q12 10 0 20" fill="none"/>`, `<path d="M-60 -10C-110 -80 -100 -20 -84 0C-100 22 -112 84 -60 12Z" fill="#FF7A1A"/>`, 2)],
  ["A pufferfish", "do not squeeze", fish("#F6F0E2", "#7A1650", `<g fill="${INK}"><circle cx="-24" cy="-18" r="4"/><circle cx="-6" cy="20" r="4"/><circle cx="-34" cy="16" r="4"/></g>`, `<g fill="#FF7A1A">${[-36, -14, 10, 34].map((x) => `<path d="M${x - 9} -38L${x} -72L${x + 10} -42Z"/><path d="M${x - 9} 40L${x} 74L${x + 10} 44Z"/>`).join("")}</g>`, 2)],
  ["A tuna", "ate the pufferfish anyway", fish("#A98BFF", "#43248A", "", `<path d="M-24 -42L-6 -78L14 -46ZM-24 44L-12 74L8 48Z" fill="#FFD60A"/>`, 3)],
  ["A barracuda", "mostly teeth", fish("#8FE3C4", "#14513F", `<path d="M-52 -6l14 12l14 -12l14 12l14 -12" fill="none"/>`, "", 6, eye(24, -26, 9))],
  ["A shark", "the classic bigger fish", fish("#93A7C9", "#8A1030", `<path d="M-4 -20v26M8 -20v26M20 -14v14" fill="none"/>`, `<path d="M-30 -38L-8 -96L20 -46Z" fill="#93A7C9"/>`, 6, eye(36, -26, 8))],
  ["An orca", "has a word with sharks", fish("#2A2F52", "#C2185B", `<path d="M-40 26C-10 56 34 54 62 38L30 20C0 36 -22 34 -40 26Z" fill="#fff"/><ellipse cx="14" cy="-26" rx="20" ry="12" fill="#fff"/>`, `<path d="M-24 -40Q-6 -100 8 -46Z" fill="#2A2F52"/>`, 4, eye(22, -26, 6))],
  ["A blue whale", "the biggest real one", fish("#4C7DF0", "#B03A6B", `<path d="M-40 28Q0 52 50 42M-34 38Q2 62 40 52" fill="none"/>`, `<path d="M-6 -48C-6 -80 -34 -88 -40 -70M-6 -48C-4 -84 26 -88 30 -68" fill="none" stroke-width="6"/>`, 0, eye(24, -18, 7))],
  ["A sea monster", "ate the whale, burped", fish("#FF4FA8", "#4A0D33", "", `<path d="M-20 -42L-34 -84L2 -50ZM24 -50L36 -94L50 -40Z" fill="#FFD60A"/>`, 7, `${eye(30, -28, 9)}${eye(8, -34, 8)}${eye(-12, -22, 7)}`)],
  ["A galaxy fish", "swallowed everything. Surely nothing is bigger", fish("#33246B", "#0D0A24", `<g fill="#FFD60A" stroke="none">${[[-40, -4], [-20, 28], [-8, -34], [6, 22], [-30, -26], [46, 46], [20, 42], [-56, 6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" style="stroke:none"/>`).join("")}</g>`, "", 5)],
];

export const SCALE_N = FISH.length;
const mod = (i) => ((i % SCALE_N) + SCALE_N) % SCALE_N;
const caption = (i, wrapped) => {
  const [name, line] = FISH[i];
  return i === 0 && wrapped ? "A plankton. Yes, it just ate the galaxy fish. There is always a bigger fish." : `${name}: ${line}.`;
};

export const scaleView = (svg, onCaption) => {
  // Five slots: two smaller, the current one, two bigger. Bigger ones are painted first.
  svg.innerHTML = Array.from({ length: 5 }, () => `<g><g class="sc"></g></g>`).join("");
  const slots = [...svg.children];
  let shown = null, said = null;
  const PX = (R * MX) / (R - 1), PY = (R * MY) / (R - 1); // the fixed point we zoom around
  // p = how far zoomed out, one unit per creature.
  return (p) => {
    const k = Math.floor(p), f = p - k, z = R ** -f;
    if (k !== shown) { shown = k; slots.forEach((g, n) => (g.firstChild.innerHTML = FISH[mod(k + 2 - n)][2])); }
    slots.forEach((g, n) => {
      const j = 2 - n; // level relative to the current creature
      let a = 1, bx = 0, by = 0; // creature j drawn at a*u + b
      for (let s = 0; s < j; s++) { bx = R * bx - R * MX; by = R * by - R * MY; a *= R; }
      for (let s = 0; s > j; s--) { bx = MX + bx / R; by = MY + by / R; a /= R; }
      g.setAttribute("transform", `translate(${PX + z * (bx - PX)} ${PY + z * (by - PY)}) scale(${z * a})`);
      g.setAttribute("opacity", j === 2 ? f.toFixed(3) : j === -2 ? (1 - f).toFixed(3) : 1);
    });
    const near = Math.round(p), key = near + "";
    if (key !== said) { said = key; onCaption(caption(mod(near), near >= SCALE_N)); }
  };
};
