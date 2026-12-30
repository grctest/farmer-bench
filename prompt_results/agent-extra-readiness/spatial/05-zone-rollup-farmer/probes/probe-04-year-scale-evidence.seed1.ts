/**
 * Fixed-seed probe 4 — year-scale evidence available in this environment.
 * A full 365-day live dispatcher year is impractical here (~10s+ per simulated
 * day). This probe records the committed seed-1 full-year artifacts and the
 * calendar/grid tick constants instead, so year-scale claims rest on a
 * reproducible artifact rather than a partial probe.
 * Run: bun prompt_results/agent-extra-readiness/spatial/05-zone-rollup-farmer/probes/probe-04-year-scale-evidence.seed1.ts
 */
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
  TICKS_PER_CROP_YEAR,
} from '../../../../../src/farmbench/core/calendar.ts';
import { GRID_TICKS_PER_YEAR } from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';

const bench = await Bun.file('realism/bench/bench.json').json();
const baseline = await Bun.file(
  'realism/baseline/2026-12-01/baseline.perf.json',
).json();
const reference = await Bun.file(
  'docs/reference/scripted-year-baseline.json',
).json();
const seedOneAttempt = reference.attempts.find(
  (attempt: any) => attempt.seed === '1',
);

console.log(
  JSON.stringify(
    {
      calendar: {
        DAYS_PER_CROP_YEAR,
        PHASES_PER_DAY,
        TICKS_PER_CROP_YEAR,
        GRID_TICKS_PER_YEAR,
        gridMatchesCalendar: GRID_TICKS_PER_YEAR === TICKS_PER_CROP_YEAR,
      },
      realismBench: {
        seed: bench.seed,
        mode: bench.mode,
        ticks: bench.ticks,
        gridEnabled: bench.fullYear?.gridEnabled ?? null,
        cellM: bench.fullYear?.cellM ?? null,
        cells: bench.fullYear?.cells ?? null,
        zonesEnabled: bench.fullYear?.singleMode?.zonesEnabled ?? null,
        gridNightCloseRuns: bench.fullYear?.gridNightClose?.n ?? null,
        finalStateHash: bench.fullYear?.finalStateHash ?? null,
      },
      realismBaseline: {
        seed: baseline.seed,
        label: baseline.label,
        ticks: baseline.fullYear?.ticks ?? null,
        finalStateHash: baseline.fullYear?.finalStateHash ?? null,
        sameFinalHashAsBench:
          baseline.fullYear?.finalStateHash ===
          bench.fullYear?.finalStateHash,
      },
      scriptedReferenceYear: {
        ruleset: reference.ruleset,
        days: reference.days,
        seeds: reference.seeds,
        seedOne: seedOneAttempt ?? null,
      },
      limitation:
        'Full 365-day live dispatcher run not executed in this pass; year-scale evidence comes from the committed seed-1 artifacts above plus source-verified live wiring.',
    },
    null,
    2,
  ),
);
