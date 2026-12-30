/**
 * Fixed-seed probe 8 — committed year-scale evidence for seed 1.
 * Reads the committed reference artifact (365-day scripted driver) and reports
 * whether any partial-coverage artifact exists in it.
 * Run: bun <this file>
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const path = join(process.cwd(), 'docs', 'reference', 'scripted-year-baseline.json');
const raw = JSON.parse(readFileSync(path, 'utf8'));
const seed1 = raw.attempts.find((a: any) => a.seed === '1');
const text = JSON.stringify(raw);

const out = {
  artifact: 'docs/reference/scripted-year-baseline.json',
  kind: raw.kind,
  schemaVersion: raw.schemaVersion,
  driver: raw.driver,
  days: raw.days,
  years: raw.years,
  seed1,
  allSeeds: raw.attempts.map((a: any) => ({
    seed: a.seed,
    outcome: a.outcome,
    profitCents: a.profitCents,
    finalHash: a.finalHash,
  })),
  mentionsPartialCoverage: /workedFraction|doneRuns|partial|coverageMask/i.test(text),
  scenarioCount: (raw.mechanicScenarios ?? []).length,
};

console.log(JSON.stringify(out, null, 2));
