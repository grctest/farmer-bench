/** Shared constants and runner for the published scripted-year reference artifact. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runScriptedFarmYears } from '../src/farmbench/runner/scripted.ts';

export const REFERENCE_SEEDS = ['1', '2', '3'] as const;
export const REFERENCE_OUTPUT = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'docs',
  'reference',
  'scripted-year-baseline.json',
);

/** The published reference is one 365-day year per seed; `allFields` rotates the field across years. */
async function referenceYears(): Promise<number> {
  return 1;
}

/** Recomputes the reference attempts from the shipped driver. */
export async function computeReferenceAttempts(): Promise<{
  readonly years: number;
  readonly attempts: readonly {
    readonly seed: string;
    readonly outcome: string;
    readonly openingNavCents: number;
    readonly terminalNavCents: number;
    readonly profitCents: number;
    readonly profitable: boolean;
    readonly harvestedCropLots: number;
    readonly finalHash: string;
  }[];
}> {
  const years = await referenceYears();
  const attempts = [];
  for (const seed of REFERENCE_SEEDS) {
    const result = await runScriptedFarmYears(
      seed,
      years,
      'dispatcher',
      undefined,
      {
        allFields: true,
      },
    );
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
  return { years, attempts };
}

/** Reads the committed reference artifact. */
export function readReferenceArtifact(): Record<string, unknown> {
  return JSON.parse(readFileSync(REFERENCE_OUTPUT, 'utf8')) as Record<
    string,
    unknown
  >;
}
