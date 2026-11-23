/** Fails when the committed reference artifact no longer matches the shipped driver. */
import {
  computeReferenceAttempts,
  readReferenceArtifact,
} from './reference-year-common.ts';

/** Published floor: every shipped reference seed must clear a modest positive NAV gain. */
export const PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1;

const artifact = readReferenceArtifact();
const expected = await computeReferenceAttempts();

const problems: string[] = [];
if (artifact['kind'] !== 'reference-year-baseline') {
  problems.push('artifact kind is not reference-year-baseline');
}
if (artifact['years'] !== expected.years) {
  problems.push(
    `artifact years ${String(artifact['years'])} != ${expected.years}`,
  );
}
const committed = artifact['attempts'];
if (
  !Array.isArray(committed) ||
  committed.length !== expected.attempts.length
) {
  problems.push('artifact attempt set is missing or malformed');
} else {
  for (const attempt of expected.attempts) {
    if (!attempt.profitable) {
      problems.push(
        `seed ${attempt.seed} is not profitable (profitCents ${attempt.profitCents})`,
      );
    }
    if (attempt.profitCents < PUBLISHED_PROFITABILITY_FLOOR_CENTS) {
      problems.push(
        `seed ${attempt.seed} profitCents ${attempt.profitCents} below published floor ${PUBLISHED_PROFITABILITY_FLOOR_CENTS}`,
      );
    }
    const recorded = committed.find(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        (entry as { seed?: unknown }).seed === attempt.seed,
    ) as Record<string, unknown> | undefined;
    if (recorded === undefined) {
      problems.push(`missing attempt for seed ${attempt.seed}`);
      continue;
    }
    if (recorded['finalHash'] !== attempt.finalHash) {
      problems.push(`finalHash drift for seed ${attempt.seed}`);
    }
    if (recorded['profitable'] !== attempt.profitable) {
      problems.push(`profitability drift for seed ${attempt.seed}`);
    }
    if (recorded['outcome'] !== attempt.outcome) {
      problems.push(`outcome drift for seed ${attempt.seed}`);
    }
    const numericFields: readonly (readonly [string, number])[] = [
      ['openingNavCents', attempt.openingNavCents],
      ['terminalNavCents', attempt.terminalNavCents],
      ['profitCents', attempt.profitCents],
      ['harvestedCropLots', attempt.harvestedCropLots],
    ];
    for (const [field, expectedValue] of numericFields) {
      if (recorded[field] !== expectedValue) {
        problems.push(
          `${field} drift for seed ${attempt.seed}: ${String(recorded[field])} != ${expectedValue}`,
        );
      }
    }
  }
}

if (problems.length > 0) {
  console.error('Reference year drift detected:');
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error(
    'Regenerate with `bun run reference:year` and review the change.',
  );
  process.exit(1);
}
console.log(
  `Reference year verified (${expected.attempts.length} seeds, ${expected.years} fields).`,
);
