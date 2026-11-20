/** Publishes a deterministic 365-day reference result for the scripted driver. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { runScriptedFarmYears } from '../src/farmbench/runner/scripted.ts';

const SEEDS = ['1', '2', '3'] as const;
const OUTPUT = join(
  import.meta.dirname,
  '..',
  'docs',
  'reference',
  'scripted-year-baseline.json',
);

const attempts = [];
for (const seed of SEEDS) {
  const result = await runScriptedFarmYears(seed, 1, 'dispatcher', undefined, {
    allFields: true,
  });
  attempts.push({
    seed,
    outcome: result.score.outcome,
    openingNavCents: result.score.opening.total,
    terminalNavCents: result.score.terminal.total,
    profitCents: result.score.profitCents,
    profitable: result.score.profitable,
    harvestedCropLots: result.harvestedCropLots,
    finalHash: result.finalHash,
  });
}

const artifact = {
  kind: 'reference-year-baseline',
  schemaVersion: 1,
  driver: 'scripted_farm_year',
  ruleset: 'standard',
  days: 365,
  allFields: true,
  seeds: [...SEEDS],
  attempts,
};

mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, `${JSON.stringify(artifact, null, 2)}\n`);
console.log(
  `wrote ${OUTPUT} (${attempts.filter((attempt) => attempt.profitable).length}/${attempts.length} profitable)`,
);
