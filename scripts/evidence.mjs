// Usage: npm run evidence -- T4 "npx vitest run"   Runs the command, saves the raw output, records the result.
import { execSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const [id, ...rest] = process.argv.slice(2),
  command = rest.join(' ');
if (!/^[A-Z]\d+$/.test(id ?? '') || !command) {
  console.error('Usage: npm run evidence -- <ID> "<command>"');
  process.exit(2);
}
const git = (a) => {
  try {
    return execSync(`git ${a}`, { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return '';
  }
};
const at = new Date().toISOString(),
  commit = git('rev-parse --short HEAD') || 'uncommitted',
  dirty = git('status --porcelain -- src scripts') !== '';
const r = spawnSync(command, { shell: true, encoding: 'utf8' });
let out = `${r.stdout ?? ''}${r.stderr ?? ''}`.replace(/\u001b\[[0-9;]*m/g, '');
const key = process.env.SMARTSPECTRA_API_KEY;
if (key) out = out.split(key).join('[key removed]');
const dir = `evidence/${id}`;
mkdirSync(dir, { recursive: true });
const file = `${dir}/${at.replace(/[:.]/g, '-')}.txt`;
const body = [
  `claim: ${id}`,
  `command: ${command}`,
  `at: ${at}`,
  `commit: ${commit}${dirty ? ' (uncommitted changes)' : ''}`,
  `exit: ${r.status}`,
  '---',
  out,
].join('\n');
writeFileSync(file, body);
const path = 'evidence/manifest.json',
  m = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : { runs: [] };
const result = (out.match(/^RESULT: (.+)$/m) ?? [])[1] ?? (r.status === 0 ? 'passed' : 'failed');
m.runs.push({
  id,
  status: r.status === 0 ? 'PASS' : 'FAIL',
  result,
  file,
  command,
  at,
  commit,
  dirty,
  sha256: createHash('sha256').update(body).digest('hex'),
});
writeFileSync(path, JSON.stringify(m, null, 2) + '\n');
console.log(`${id} ${r.status === 0 ? 'PASS' : 'FAIL'}  ${result}  ->  ${file}`);
process.exit(r.status ?? 1);
