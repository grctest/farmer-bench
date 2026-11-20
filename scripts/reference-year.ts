/** Publishes a deterministic all-fields reference result for the scripted driver. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import {
  computeReferenceAttempts,
  REFERENCE_OUTPUT,
  REFERENCE_SEEDS,
} from './reference-year-common.ts';

const { years, attempts } = await computeReferenceAttempts();

const artifact = {
  kind: 'reference-year-baseline',
  schemaVersion: 1,
  driver: 'scripted_farm_year',
  ruleset: 'standard',
  days: 365,
  allFields: true,
  years,
  seeds: [...REFERENCE_SEEDS],
  attempts,
};

mkdirSync(dirname(REFERENCE_OUTPUT), { recursive: true });
writeFileSync(REFERENCE_OUTPUT, `${JSON.stringify(artifact, null, 2)}\n`);
console.log(
  `wrote ${REFERENCE_OUTPUT} (${attempts.filter((attempt) => attempt.profitable).length}/${attempts.length} profitable, ${years} fields)`,
);
