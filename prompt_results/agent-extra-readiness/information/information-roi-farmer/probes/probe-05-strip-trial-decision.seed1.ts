/**
 * Seed-1 probe: does a strip trial arrive in time and with enough confidence to
 * change a variety decision inside one 365-day season?
 *
 * Run: bun probe-05-strip-trial-decision.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  stripTrialEstimate,
  stripTrialVarietyDecision,
  stripTrialYearHarvestDay,
  stripTrialSettlementDue,
} from '../../../../../src/farmbench/engine/strip-trials.ts';
import { createStripTrialRecord } from '../../../../../src/farmbench/engine/strip-trials.ts';

const seed = '1';
const run = await createRun({ seed });
const field = run.state.fields[0]!;

function makeTrial(durationYears: number, replicates: number) {
  return createStripTrialRecord({
    id: `TRIAL-${durationYears}`,
    field,
    cropId: 'corn',
    varietyA: 'corn_early_95rm',
    varietyB: 'corn_full_110rm',
    clock: { yearIndex: 0, day: 1, phase: 'morning', ticks: 0 },
    durationYears,
    replicates,
    noiseMultiplier: 0.65,
  });
}

const out: Record<string, unknown> = { seed };
const rows: unknown[] = [];
for (const duration of [1, 2, 3]) {
  const trial = makeTrial(duration, 3);
  const atHarvestYear0 = stripTrialEstimate(
    trial,
    { yearIndex: 0, day: 300, phase: 'morning', ticks: 1196 },
    seed,
  );
  const decisionYear0 = stripTrialVarietyDecision(atHarvestYear0);
  const later: unknown[] = [];
  for (let yearIndex = 1; yearIndex <= 3; yearIndex++) {
    const est = stripTrialEstimate(
      trial,
      { yearIndex, day: 300, phase: 'morning', ticks: (yearIndex * 365 + 300) * 4 },
      seed,
    );
    const decision = stripTrialVarietyDecision(est);
    later.push({
      yearIndex,
      completedYears: est.completedYears,
      annualMeanDifference: est.annualMeanDifference,
      standardError: est.standardError,
      confidence80: est.confidence80,
      confidence: est.confidence,
      decisionVarietyId: decision?.varietyId ?? null,
    });
  }
  rows.push({
    durationYears: duration,
    harvestDayForYear0: stripTrialYearHarvestDay(trial, 0),
    settlementDueAtDay300: stripTrialSettlementDue(
      trial,
      { yearIndex: 0, day: 300, phase: 'morning', ticks: 1196 },
    ),
    year0: {
      completedYears: atHarvestYear0.completedYears,
      annualMeanDifference: atHarvestYear0.annualMeanDifference,
      confidence: atHarvestYear0.confidence,
      decisionVarietyId: decisionYear0?.varietyId ?? null,
    },
    later,
  });
}
out.trials = rows;
console.log(JSON.stringify(out, null, 2));
