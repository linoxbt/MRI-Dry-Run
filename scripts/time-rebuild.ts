// T3 proof: times 200 picture rebuilds and prints the median and the slowest.
// Usage: npx tsx scripts/time-rebuild.ts
// A rebuild is what the app does each time it redraws the scan picture: shift every collected line,
// then one 256 x 256 inverse FFT. Ten warm-up rebuilds run first and are not counted.
import { cpus, platform } from 'node:os';
import { N, ScanEngine, phantom } from '../src/core/engine';

const engine = new ScanEngine(phantom());
engine.begin();
for (let i = 0; i < N; i++) engine.addLine(Math.sin(i / 20) * 8); // a full picture of breathing shifts

for (let i = 0; i < 10; i++) engine.picture(3);
const ms: number[] = [];
for (let i = 0; i < 200; i++) {
  const t0 = performance.now();
  engine.picture(i % 16);
  ms.push(performance.now() - t0);
}
ms.sort((a, b) => a - b);
const median = (ms[99]! + ms[100]!) / 2,
  slowest = ms[199]!;
const machine = `${cpus()[0]?.model ?? 'unknown CPU'}, ${platform()}, Node ${process.version}`;
console.log(`machine: ${machine}`);
console.log(`rebuilds timed: ${ms.length} (after 10 warm-up)`);
console.log(`fastest ${ms[0]!.toFixed(2)} ms, median ${median.toFixed(2)} ms, slowest ${slowest.toFixed(2)} ms`);
const pass = slowest < 16;
console.log(
  `RESULT: median ${median.toFixed(1)} ms, slowest ${slowest.toFixed(1)} ms of 200 (cloud machine, not Lino's laptop)`,
);
process.exit(pass ? 0 : 1);
