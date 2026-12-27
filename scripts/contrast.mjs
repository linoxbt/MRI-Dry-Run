// U4 proof: reads the colours from the app's CSS and prints the contrast of every text pairing.
// Usage: node scripts/contrast.mjs
import { readFileSync } from 'node:fs';
const css = readFileSync('src/renderer/index.html', 'utf8');
const root = css.match(/:root\s*{([^}]*)}/)?.[1] ?? '';
const v = Object.fromEntries([...root.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const l = c.map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
// Every place text sits on a colour in the page: [text, background, where].
const pairs = [
  ['ink', 'bg', 'headings and body text'],
  ['ink', 'panel', 'text on navy'],
  ['muted', 'bg', 'status line, notes, labels, footer'],
  ['muted', 'panel', 'muted text on navy'],
  ['teal', 'bg', 'holding, sharp, section labels'],
  ['gold', 'bg', 'breath seen, some blur'],
  ['coral', 'bg', 'ruined, unreadable, errors'],
  ['teal', 'panel', 'chosen option label'],
  ['panel', 'ink', 'main button label'],
  ['bg', 'coral', 'RECORDED SESSION banner'],
  ['paperink', 'paper', 'consent text'],
  ['papermuted', 'paper', 'consent notes'],
  ['paperaccent', 'paper', 'consent numbers and label'],
  ['paper', 'paperink', 'consent main button label'],
];
let low = Infinity;
for (const [fg, bg, where] of pairs) {
  if (!v[fg] || !v[bg]) throw new Error(`colour --${fg} or --${bg} not found in :root`);
  const r = ratio(v[fg], v[bg]);
  low = Math.min(low, r);
  console.log(`${r.toFixed(2).padStart(6)}:1  ${fg} ${v[fg]} on ${bg} ${v[bg]}  (${where})`);
}
console.log('Disabled buttons are drawn at 45% opacity and are left out, as WCAG allows for inactive controls.');
console.log(`RESULT: lowest ${low.toFixed(1)}:1 across ${pairs.length} text pairings`);
process.exit(low >= 7 ? 0 : 1);
