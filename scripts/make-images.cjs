// Draws the app icons, favicon and link-preview image from real kolams.
// Usage: node scripts/make-images.cjs   (needs Playwright with Chromium)
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const S = 60;
const portXY = (x0, y0, p) => [[x0 + S / 2, y0], [x0 + S, y0 + S / 2], [x0 + S / 2, y0 + S], [x0, y0 + S / 2]][p];
function pieceD(x0, y0, a, b) {
  const [ax, ay] = portXY(x0, y0, a), [bx, by] = portXY(x0, y0, b);
  if ((a + b) % 2 === 0) return `M${ax} ${ay}L${bx} ${by}`;
  const cx = (a === 1 || b === 1) ? x0 + S : x0, cy = (a === 2 || b === 2) ? y0 + S : y0;
  const z = (ax - cx) * (by - cy) - (ay - cy) * (bx - cx);
  return `M${ax} ${ay}A${S / 2} ${S / 2} 0 0 ${z > 0 ? 1 : 0} ${bx} ${by}`;
}
const PAL = ["#ffb12b", "#ff5cad", "#3fd0c9", "#ffd23f"];
function kolamGroup(P, x, y, size, width = 8, dots = true) {
  const k = size / (P.C * S);
  let s = `<g transform="translate(${x} ${y}) scale(${k})">`;
  if (dots) for (let r = 1; r < P.R; r++) for (let c = 1; c < P.C; c++) s += `<circle cx="${c * S}" cy="${r * S}" r="5" fill="#fff3e2"/>`;
  P.tiles.forEach((t, i) => {
    const r = Math.floor(i / P.C), c = i % P.C, col = PAL[Math.min(r, c, P.R - 1 - r, P.C - 1 - c) % PAL.length];
    for (const [a, b] of t) s += `<path d="${pieceD(c * S, r * S, a, b)}" fill="none" stroke="${col}" stroke-width="${width}" stroke-linecap="round"/>`;
  });
  return s + "</g>";
}

(async () => {
  const { genSolution, seeded } = await import(path.join(__dirname, "../public/kolam.js"));
  const icon = genSolution(seeded("icon"), 4, 4);      // the four-petal kolam
  const og = genSolution(seeded("og-preview"), 6, 6);
  const iconSVG = (size, pad, round) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    `<rect width="${size}" height="${size}" rx="${round}" fill="#141a33"/>` + kolamGroup(icon, pad, pad, size - 2 * pad, 11, false) + `</svg>`;
  const out = path.join(__dirname, "../public");
  fs.writeFileSync(path.join(out, "icons/favicon.svg"), iconSVG(64, 6, 14));

  const ogSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">` +
    `<rect width="1200" height="630" fill="#141a33"/>` +
    `<rect x="650" y="45" width="540" height="540" rx="40" fill="#1e2747" stroke="#ffb12b" stroke-width="8"/>` +
    kolamGroup(og, 680, 75, 480, 8) +
    `<text x="70" y="250" font-family="Trebuchet MS, Verdana, sans-serif" font-weight="700" font-size="96" fill="#fff3e2">Daily</text>` +
    `<text x="70" y="350" font-family="Trebuchet MS, Verdana, sans-serif" font-weight="700" font-size="96" fill="#ffb12b">Kolam</text>` +
    `<text x="72" y="430" font-family="Trebuchet MS, Verdana, sans-serif" font-size="34" fill="#b9c0dc">Turn the tiles. Join one unbroken line.</text>` +
    `<text x="72" y="478" font-family="Trebuchet MS, Verdana, sans-serif" font-size="34" fill="#b9c0dc">A new kolam every day.</text></svg>`;

  const browser = await chromium.launch(), page = await browser.newPage();
  const shot = async (svg, w, h, file) => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);
    await page.screenshot({ path: path.join(out, file), omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
  };
  await shot(iconSVG(512, 56, 0), 512, 512, "icons/icon-512.png");
  await shot(iconSVG(192, 21, 0), 192, 192, "icons/icon-192.png");
  await shot(iconSVG(512, 110, 0), 512, 512, "icons/icon-maskable-512.png");
  await shot(iconSVG(180, 20, 0), 180, 180, "icons/apple-touch-icon.png");
  await shot(ogSVG, 1200, 630, "og.png");
  await browser.close();
  console.log("images written");
})();
