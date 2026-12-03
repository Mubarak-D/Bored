// Hand-drawn SVG pictures for some Myth Check claims, shown only after you answer. No image files.
// Numbers are rounded, widely quoted figures and are marked "about". Key = start of the claim text.
const INK = "#1B1F3B", C = { pink: "#FF4FA8", sky: "#2FC4FF", mint: "#2EE6A0", lilac: "#A98BFF", orange: "#FF7A1A", sun: "#FFD60A", paper: "#F6F0E2" };
const wrap = (alt, w, h, body) => ({ alt, svg: `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${alt}" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" font-family="Nunito, system-ui, sans-serif">${body}</svg>` });

// Horizontal bar chart: rows are [label, value, text, color].
const bars = (alt, rows) => {
  const max = Math.max(...rows.map((r) => r[1]));
  const body = rows.map(([label, v, text, col], i) => {
    const y = 8 + i * 58, w = Math.max(24, (v / max) * 130);
    return `<text x="4" y="${y + 14}" font-size="15" font-weight="700" fill="${INK}" stroke="none">${label}</text><rect x="4" y="${y + 22}" width="${w}" height="26" rx="6" fill="${col}"/><text x="${w + 10}" y="${y + 41}" font-size="15" font-weight="800" fill="${INK}" stroke="none">${text}</text>`;
  }).join("");
  return wrap(alt, 340, rows.length * 58 + 8, body);
};

const cube = (x, y, s = 34) => `<path d="M${x} ${y}h${s}v${s}h-${s}zM${x} ${y}l10 -10h${s}l-10 10M${x + s} ${y}l10 -10v${s}l-10 10" fill="${C.mint}"/>`;

const PICS = {
  "Octopuses have three hearts": () => wrap("An octopus with three red hearts inside its head.", 240, 200,
    `<ellipse cx="120" cy="70" rx="62" ry="54" fill="${C.pink}"/><path d="M70 110c-20 30-30 50-50 60M92 118c-6 30-8 50-20 70M120 122v66M148 118c6 30 8 50 20 70M170 110c20 30 30 50 50 60" fill="none"/><circle cx="102" cy="52" r="7" fill="#fff"/><circle cx="138" cy="52" r="7" fill="#fff"/><g fill="#FF2E2E"><circle cx="98" cy="86" r="9"/><circle cx="122" cy="94" r="9"/><circle cx="146" cy="86" r="9"/></g>`),
  "Wombat poop is cube-shaped": () => wrap("Four little cubes, which is what wombat droppings look like.", 240, 120, `${cube(24, 56)}${cube(76, 44)}${cube(132, 58)}${cube(182, 42)}`),
  "A day on Venus": () => bars("Bars: one Venus day is about 243 Earth days, one Venus year is about 225.", [["One Venus day", 243, "about 243 Earth days", C.orange], ["One Venus year", 225, "about 225 Earth days", C.sun]]),
  "Seasons happen because": () => wrap("The Sun on the left and Earth tilted on its axis, which causes the seasons.", 300, 180,
    `<circle cx="56" cy="90" r="40" fill="${C.sun}"/><circle cx="210" cy="90" r="46" fill="${C.sky}"/><path d="M186 154L234 26" stroke-dasharray="7 6" fill="none"/><path d="M168 76c28 14 52 6 76 24" fill="none"/><text x="150" y="172" font-size="14" font-weight="800" fill="${INK}" stroke="none" text-anchor="middle">Tilt, not distance</text>`),
  "Giraffes and humans": () => wrap("Seven neck bones in a giraffe, long ones, and seven in a person, short ones.", 320, 150,
    `<text x="4" y="18" font-size="14" font-weight="700" fill="${INK}" stroke="none">Giraffe: 7 long bones</text>${Array.from({ length: 7 }, (_, i) => `<rect x="${6 + i * 44}" y="26" width="40" height="30" rx="8" fill="${C.sun}"/>`).join("")}<text x="4" y="92" font-size="14" font-weight="700" fill="${INK}" stroke="none">Human: 7 short bones</text>${Array.from({ length: 7 }, (_, i) => `<rect x="${6 + i * 16}" y="100" width="13" height="30" rx="4" fill="${C.pink}"/>`).join("")}`),
  "Australia is wider": () => bars("Bars: Australia is about 4,000 km across, the Moon about 3,474 km.", [["Australia, east to west", 4000, "about 4,000 km", C.mint], ["The Moon", 3474, "about 3,474 km", C.paper]]),
  "Mount Everest is the tallest": () => bars("Bars: Everest is about 8.8 km above sea level, Mauna Kea about 10.2 km from ocean floor to peak.", [["Everest, from sea level", 8.8, "about 8.8 km", C.sky], ["Mauna Kea, base to peak", 10.2, "about 10.2 km", C.orange]]),
  "The Sahara is the largest": () => bars("Bars: Antarctica is about 14.2 million square km, the Sahara about 9.2 million.", [["Antarctica", 14.2, "about 14.2 M km²", C.sky], ["Sahara", 9.2, "about 9.2 M km²", C.sun]]),
  "Sharks are older than trees": () => bars("Bars: sharks about 450 million years, trees about 385 million years.", [["Sharks", 450, "about 450 M years", C.sky], ["First trees", 385, "about 385 M years", C.mint]]),
  "Cleopatra lived closer": () => bars("Bars: about 2,500 years from the Great Pyramid to Cleopatra, about 2,000 years from Cleopatra to the Moon landing.", [["Pyramid to Cleopatra", 2500, "about 2,500 years", C.lilac], ["Cleopatra to Moon landing", 2000, "about 2,000 years", C.pink]]),
  "Lightning can be hotter": () => bars("Bars: a lightning bolt is about 30,000 degrees Celsius, the Sun's surface about 5,500.", [["Lightning bolt", 30000, "about 30,000 °C", C.sun], ["Sun's surface", 5500, "about 5,500 °C", C.orange]]),
  "Peanuts are not true nuts": () => wrap("A peanut plant with its pods growing underground, like a bean.", 260, 190,
    `<path d="M0 70H260" stroke-dasharray="8 6" fill="none"/><path d="M130 70V30M130 46c-22 -4 -36 -18 -38 -30M130 46c22 -4 36 -18 38 -30" stroke="${C.mint}" stroke-width="6" fill="none"/><path d="M130 70V110M130 110L84 106M130 110L162 132" fill="none"/><g fill="${C.sun}"><path d="M70 120c-16 -4 -18 -30 0 -32c14 0 14 12 22 16c10 6 6 24 -8 22c-6 0 -8 -4 -14 -6z"/><path d="M150 134c12 -14 36 -10 38 6c2 14 -12 22 -26 18c-8 -4 -12 -12 -12 -24z"/></g><text x="130" y="178" font-size="14" font-weight="800" fill="${INK}" stroke="none" text-anchor="middle">Pods grow underground</text>`),
  "The children's book series is spelled": () => wrap("The word Berenstain with the letter A highlighted.", 300, 90,
    `<text x="150" y="56" font-size="38" font-weight="900" fill="${INK}" stroke="none" text-anchor="middle" font-family="Fredoka, system-ui, sans-serif">Berenst<tspan fill="${C.pink}" text-decoration="underline">a</tspan>in</text>`),
};

export const pic = (claim) => {
  const key = Object.keys(PICS).find((k) => claim.startsWith(k));
  return key ? PICS[key]() : null;
};
