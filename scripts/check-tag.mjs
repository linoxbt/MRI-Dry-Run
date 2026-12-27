// O1 proof: reads every post under the challenge tag from the DEV API and lists any whose title or
// description mentions MRI, scan or breath-hold. The agent runs it; Lino reads the list.
// Usage: node scripts/check-tag.mjs [your-dev-username]
// Posts by the username given are left out. A match is not proof of a rival: read each one.
const me = (process.argv[2] ?? '').toLowerCase();
const words = /\bMRI\b|\bscan|breath[- ]?hold/i;
const all = [];
for (let page = 1; page <= 20; page++) {
  const r = await fetch(`https://dev.to/api/articles?tag=presagechallenge&per_page=100&page=${page}`, {
    headers: { 'User-Agent': 'check-tag-script', Accept: 'application/json' },
  });
  if (!r.ok) {
    console.log(`RESULT: DEV API answered ${r.status} on page ${page}`);
    process.exit(1);
  }
  const batch = await r.json();
  all.push(...batch);
  if (batch.length < 100) break;
}
const others = all.filter((a) => (a.user?.username ?? '').toLowerCase() !== me);
const hits = others.filter((a) => words.test(`${a.title} ${a.description ?? ''}`));
console.log(`checked on: ${new Date().toISOString()}`);
console.log(`posts under #presagechallenge: ${all.length}${me ? `, ${all.length - others.length} by ${me} left out` : ''}`);
for (const a of hits) console.log(`  ${a.readable_publish_date}  ${a.title}  ${a.url}`);
console.log(`RESULT: ${hits.length} other posts mention MRI, scan or breath-hold, of ${others.length} checked`);
process.exit(hits.length ? 1 : 0);
