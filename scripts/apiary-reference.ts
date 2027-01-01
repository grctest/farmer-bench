/** Writes the committed fixed-seed apiary-only reference baseline artifact. */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonicalHash } from '../src/farmbench/core/canonical.ts';
import {
  DRIVER_BANDS,
  driverWithinBand,
  runLifecycleDriver,
} from '../src/farmbench/runner/lifecycle-drivers.ts';

const REFERENCE_SEEDS = ['1', '2', '3'] as const;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = join(ROOT, 'docs', 'reference', 'apiary-baseline.json');

function positiveIntOption(name: string): number | undefined {
  const index = process.argv.indexOf(name);
  if (index < 0) return undefined;
  const raw = process.argv[index + 1];
  const value = Number(raw);
  if (raw === undefined || !/^\d+$/.test(raw) || !Number.isSafeInteger(value)) {
    throw new Error(`${name} requires a positive integer`);
  }
  return value;
}

const seedLimit = positiveIntOption('--seeds') ?? REFERENCE_SEEDS.length;
const days = positiveIntOption('--days') ?? 365;
const band = DRIVER_BANDS.find(
  (entry) => entry.driverId === 'apiary_season_loop',
);
if (band === undefined) throw new Error('apiary_season_loop band is missing');

const attempts = [];
for (const seed of REFERENCE_SEEDS.slice(0, seedLimit)) {
  const result = await runLifecycleDriver('apiary_season_loop', seed, days);
  const openingNavCents = result.openingNavCents ?? 0;
  const ratio = openingNavCents > 0 ? result.navCents / openingNavCents : 0;
  attempts.push({
    seed,
    outcome: result.outcome,
    openingNavCents,
    terminalNavCents: result.navCents,
    cashCents: result.cashCents,
    profitCents: result.navCents - openingNavCents,
    navRatio: ratio,
    withinBand: driverWithinBand(
      'apiary_season_loop',
      Math.max(1, openingNavCents),
      result.navCents,
    ),
    ticks: result.ticks,
    choresOk: result.choresOk,
    choresRejected: result.choresRejected,
    finalHash: result.finalHash,
  });
}

const body = {
  kind: 'apiary-reference-baseline',
  schemaVersion: 1,
  driver: 'apiary_season_loop',
  ruleset: 'realism_v1',
  persona: 'apiary-only honey farmer',
  days,
  seeds: REFERENCE_SEEDS.slice(0, seedLimit),
  band: {
    minTerminalNavRatio: band.minTerminalNavRatio,
    maxTerminalNavRatio: band.maxTerminalNavRatio,
    basis: band.basis,
    caveat:
      'loss guard only; the band is provisional-interim and does not establish apiary profitability',
  },
  attempts,
};
const artifact = {
  ...body,
  artifactHash: canonicalHash(body),
};
writeFileSync(OUTPUT, `${JSON.stringify(artifact, null, 2)}\n`);
console.log(`wrote ${OUTPUT}`);
