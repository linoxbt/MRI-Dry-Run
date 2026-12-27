// U1, U2, O2 and R1 proofs: print what Lino wrote in evidence/notes/<ID>.json and check it against
// the target. Lino writes these files himself; this script never writes them.
// Usage: node scripts/read-notes.mjs U1
//
// The shapes it expects:
//   U1.json  { "people": [ { "initial": "A", "minutes": 3.2, "outcome": "finished alone" } ] }
//            outcome is "finished alone", "needed help" or "gave up". For testers record first initial,
//            time taken and outcome. Nothing else, so any other field is refused.
//   U2.json  { "checks": [ { "what": "cover the camera", "endedAfterSeconds": 1.4, "screenSaid": "..." } ] }
//            the five checks: cover the camera, leave, turn off the light, cover your chest, talk
//   O2.json  { "link": "https://...", "checkedOn": "2026-12-27", "listingSays": "...", "mentionsCamera": false }
//   R1.json  { "items": [ { "requirement": "...", "done": true, "link": "https://..." } ] }
import { existsSync, readFileSync } from 'node:fs';
const id = process.argv[2];
const file = `evidence/notes/${id}.json`;
const done = (ok, result) => {
  console.log(`RESULT: ${result}`);
  process.exit(ok ? 0 : 1);
};
if (!['U1', 'U2', 'O2', 'R1'].includes(id ?? '')) {
  console.error('Usage: node scripts/read-notes.mjs <U1|U2|O2|R1>');
  process.exit(2);
}
if (!existsSync(file)) done(false, `${file} has not been written yet`);
const n = JSON.parse(readFileSync(file, 'utf8'));
console.log(`notes: ${file}`);

if (id === 'U1') {
  const people = n.people ?? [];
  const allowed = ['initial', 'minutes', 'outcome'];
  for (const p of people) {
    const extra = Object.keys(p).filter((k) => !allowed.includes(k));
    if (extra.length) done(false, `refused: extra fields about a tester (${extra.join(', ')})`);
    if (!/^[A-Za-z]$/.test(p.initial ?? '')) done(false, 'refused: initial must be one letter');
    console.log(`  ${p.initial}: ${p.minutes} minutes, ${p.outcome}`);
  }
  const ok = people.filter((p) => p.outcome === 'finished alone' && p.minutes < 4).length;
  done(people.length >= 3 && ok === people.length, `${ok} of ${people.length} people finished alone in under 4 minutes`);
}
if (id === 'U2') {
  const checks = n.checks ?? [];
  for (const c of checks) console.log(`  ${c.what}: ended after ${c.endedAfterSeconds} s, screen said "${c.screenSaid}"`);
  const ok = checks.filter((c) => Number(c.endedAfterSeconds) <= 2).length;
  done(checks.length >= 5 && ok === checks.length, `${ok} of ${checks.length} blocked views ended the try within 2 s`);
}
if (id === 'O2') {
  for (const k of ['link', 'checkedOn', 'listingSays', 'mentionsCamera']) console.log(`  ${k}: ${n[k]}`);
  const ok = !!n.link && !!n.checkedOn && !!n.listingSays && typeof n.mentionsCamera === 'boolean';
  done(ok, ok ? `MyMRI listing checked on ${n.checkedOn}` : 'link, date, what the listing says, or mentionsCamera missing');
}
if (id === 'R1') {
  const items = n.items ?? [];
  for (const i of items) console.log(`  [${i.done ? 'x' : ' '}] ${i.requirement} ${i.link ?? '(no link)'}`);
  const ok = items.filter((i) => i.done && i.link).length;
  done(items.length > 0 && ok === items.length, `${ok} of ${items.length} requirements done with a link`);
}
