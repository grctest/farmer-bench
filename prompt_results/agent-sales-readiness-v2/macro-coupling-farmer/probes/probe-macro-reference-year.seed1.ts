/**
 * Fixed-seed (seed 1) full-year reference artifact inspection.
 * The committed scripted 365-day year is expensive to re-run live (~8.7 s per
 * dispatcher day); this probe records the committed seed-1 attempt so the
 * report can cite the full-year outcome (outcome, NAV, profit, harvested lots)
 * without claiming a fresh dispatch run.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const artifactPath = join(here, '../../../../docs/reference/scripted-year-baseline.json');
const artifact = JSON.parse(readFileSync(artifactPath, 'utf8'));
const attempt = artifact.attempts.find((a: any) => a.seed === '1');
const out = {
  artifact: 'docs/reference/scripted-year-baseline.json',
  driver: artifact.driver,
  days: artifact.days,
  allFields: artifact.allFields,
  artifactHash: artifact.artifactHash ?? null,
  seed1Attempt: attempt ?? null,
  note: 'harvestedCropLots is structurally 0 at the committed one-year horizon',
};
console.log(JSON.stringify(out, null, 2));
