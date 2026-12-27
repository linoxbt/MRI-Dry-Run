// Fails the build when banned writing appears in anything a person will read.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
const cfg = JSON.parse(readFileSync('writing/banned.json', 'utf8'));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const terms = [...cfg.words, ...cfg.phrases, ...cfg.claims].map((t) => [
  t,
  new RegExp(`(?<![\\w-])${esc(t)}(?![\\w-])`, 'i'),
]);
const files = [];
const walk = (p) => {
  if (!existsSync(p)) return;
  statSync(p).isDirectory()
    ? readdirSync(p).forEach((f) => walk(join(p, f)))
    : /\.(md|html|json|ts|css)$/.test(p) && files.push(p);
};
(process.argv.length > 2 ? process.argv.slice(2) : cfg.scan).forEach(walk);
let hits = 0;
for (const f of files)
  readFileSync(f, 'utf8')
    .split('\n')
    .forEach((raw, i) => {
      let line = raw.replace(/\u2019/g, "'");
      for (const a of cfg.allow) line = line.replace(new RegExp(esc(a), 'gi'), '');
      // In code, check only quoted text and markup, so identifiers and operators never trip it.
      if (extname(f) === '.ts') line = (line.match(/'[^']*'|"[^"]*"|`[^`]*`/g) ?? []).join(' ');
      if (extname(f) === '.html') line = line.replace(/<[^>]*>/g, ' ');
      if (extname(f) === '.md') line = line.replace(/!\[/g, '[').replace(/https?:\S+/g, '');
      const found = terms
        .filter(([, re]) => re.test(line))
        .map(([t]) => t)
        .concat(cfg.characters.filter((c) => line.includes(c)));
      if (found.length) {
        hits += found.length;
        console.log(`${f}:${i + 1}  ${found.join(', ')}`);
      }
    });
console.log(`${files.length} files checked, ${hits} banned items found`);
process.exit(hits ? 1 : 0);
