// Writes README.md from scorecard.json + evidence/manifest.json. Nobody edits README.md by hand.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const card = JSON.parse(readFileSync('scorecard.json', 'utf8'));
const runs = existsSync('evidence/manifest.json')
  ? JSON.parse(readFileSync('evidence/manifest.json', 'utf8')).runs
  : [];
const problems = [],
  latest = {};
for (const r of runs) {
  latest[r.id] = r;
  if (!existsSync(r.file)) problems.push(`${r.id}: proof file missing: ${r.file}`);
  else if (createHash('sha256').update(readFileSync(r.file)).digest('hex') !== r.sha256)
    problems.push(`${r.id}: proof file was edited after the run: ${r.file}`);
}
let pass = 0,
  total = 0;
const row = ([id, claim, target]) => {
  total++;
  const r = latest[id];
  if (r?.status === 'PASS') pass++;
  const cells = [id, claim, target, r?.result ?? 'not measured yet', r?.status ?? 'NOT RUN'];
  return `| ${cells.join(' | ')} | ${r ? `[proof](${r.file})` : 'none'} |`;
};
const head = [
  '| ID | Claim | Target | Result | Status | Proof |',
  '| --- | --- | --- | --- | --- | --- |',
];
const tables = card.groups
  .map((g) => [`## ${g.name}`, '', ...head, ...g.rows.map(row)].join('\n'))
  .join('\n\n');
// Notes sit under the tables. They explain a row; they never change its status.
const notes = Object.entries(card.notes ?? {}).map(([id, lines]) => `**${id}.** ${lines.join(' ')}`);
const md = [
  `# ${card.name}`,
  card.line,
  `**Score: ${pass} of ${total} proven.** Every row links to raw output. Anything not run says so.`,
  card.video && `[Watch the demo](${card.video})`,
  tables,
  notes.length && ['## Notes on the rows', ...notes].join('\n\n'),
  '## Run it',
  `\`\`\`bash\n${card.run.join('\n')}\n\`\`\``,
  card.runNote.join(' '),
  '## Not proven',
  card.limits.map((l) => `- ${l}`).join('\n'),
  'How it works: [docs/SPEC.pdf](docs/SPEC.pdf). Raw proof: [evidence](evidence/README.md).',
]
  .filter(Boolean)
  .join('\n\n')
  .concat('\n');
for (const h of [
  'Features',
  'Architecture',
  'Tech Stack',
  'Overview',
  'Introduction',
  'About',
  'Specification',
  'Roadmap',
])
  if (new RegExp(`^#+ .*\\b${h}\\b`, 'im').test(md))
    problems.push(`README has a "${h}" heading. It is a scorecard.`);
// evidence/README.md: how to rerun each proof, one line per ID, from the latest run in the manifest.
const ids = card.groups.flatMap((g) => g.rows.map(([id]) => id));
const evidenceMd = [
  '# Evidence',
  'Written by `npm run scorecard` from manifest.json. Nobody edits this folder by hand.',
  'Rerun any proof with `npm run evidence -- <ID> "<command>"`. Failed runs stay; the manifest lists every run.',
  ids.map((id) => `- ${id}: ${latest[id] ? `\`${latest[id].command}\`` : 'not run yet'}`).join('\n'),
  'sessions/ holds raw breathing recordings of Lino. notes/ holds what Lino saw, in his words.',
]
  .join('\n\n')
  .concat('\n');
if (process.argv.includes('--check')) {
  if (!existsSync('evidence/README.md') || readFileSync('evidence/README.md', 'utf8') !== evidenceMd)
    problems.push('evidence/README.md does not match the manifest. Run: npm run scorecard');
  if (!existsSync('README.md') || readFileSync('README.md', 'utf8') !== md)
    problems.push('README.md does not match the evidence. Run: npm run scorecard');
} else {
  writeFileSync('README.md', md);
  writeFileSync('evidence/README.md', evidenceMd);
}
problems.forEach((p) => console.log(p));
console.log(`${pass} of ${total} proven, ${problems.length} problems`);
process.exit(problems.length ? 1 : 0);
