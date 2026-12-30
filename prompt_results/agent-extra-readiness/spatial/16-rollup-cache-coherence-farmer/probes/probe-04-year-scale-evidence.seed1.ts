/**
 * Fixed-seed probe 4 — year-scale evidence (seed 1).
 * No 365-day live dispatcher year is executed here (see verification.md);
 * this probe records the year-scale constants and the recorded full-year
 * artifact that certifies a grid+zone 1,460-tick seed-1 run.
 * Run: bun prompt_results/agent-extra-readiness/spatial/16-rollup-cache-coherence-farmer/probes/probe-04-year-scale-evidence.seed1.ts
 */
import { readFileSync, existsSync } from 'node:fs';
import { TICKS_PER_CROP_YEAR } from '../../../../../src/farmbench/core/calendar.ts';
import { GRID_TICKS_PER_YEAR } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';

const baselinePath = 'realism/baseline/2026-12-01/baseline.perf.json';
const baseline = existsSync(baselinePath)
  ? JSON.parse(readFileSync(baselinePath, 'utf8'))
  : null;

console.log(
  JSON.stringify(
    {
      constants: {
        TICKS_PER_CROP_YEAR,
        GRID_TICKS_PER_YEAR,
        ticksPerDay: TICKS_PER_CROP_YEAR / 365,
      },
      fullYearArtifact: baseline?.fullYear ?? null,
      artifactPresent: baseline !== null,
      note:
        'Full 365-day live dispatcher years were not run in this environment; year-scale evidence rests on this artifact plus source verification.',
    },
    null,
    2,
  ),
);