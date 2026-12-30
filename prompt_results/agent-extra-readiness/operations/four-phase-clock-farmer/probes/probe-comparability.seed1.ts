import { createRun, snapshot } from '../../../../../src/farmbench/engine/facade.ts';
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import { advancePhase, initialClock } from '../../../../../src/farmbench/engine/clock.ts';

const runs = await Promise.all([
  createRun({ seed: '1' }),
  createRun({ seed: '1' }),
]);
const hashes = runs.map((run) => snapshot(run).stateHash);
const traces = runs.map(() => {
  let clock = initialClock();
  const rows: string[] = [];
  for (let i = 0; i < 1460; i += 1) {
    rows.push(`${clock.yearIndex}:${clock.day}:${clock.phase}`);
    clock = advancePhase(clock);
  }
  return canonicalHash(rows);
});
console.log(JSON.stringify({
  openingHashes: hashes,
  sameOpeningHash: hashes[0] === hashes[1],
  traceHashes: traces,
  sameTraceHash: traces[0] === traces[1],
}, null, 2));
