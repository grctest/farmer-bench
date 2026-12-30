/**
 * Fixed-seed crop-reach probe for the summer heat-spike farmer lens (prompt 79).
 * Does the seeded spike's higher maximum temperature change flowering heat
 * loss and final grade on the affected field?
 * Run: bun prompt_results/agent-environmental-readiness-v2/summer-heat-spike-farmer/probes/probe-crop-reach.seed1.ts
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../../src/farmbench/engine/agronomy.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import {
  evaluateCropKillGates,
} from '../../../../src/farmbench/engine/crop-kill-gates.ts';
import { grainTestWeightBand, harvestGradeForCrop } from '../../../../src/farmbench/engine/crop-quality.ts';
import { createCropStand, type CropStand } from '../../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../../src/farmbench/engine/scenario.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import {
  createClimateSystem,
  heatSpikeUpliftForDay,
  weatherForField,
  weatherForRunDay,
  weatherMonthForRunDay,
  fieldWeatherProfileForField,
} from '../../../../src/farmbench/engine/weather.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const initialState = buildStartingState(catalog);
// Persist the catalog-backed regime the way the real climate system does.
const state = runTick(
  { ...initialState, clock: clockAtTick(0) },
  [createClimateSystem(catalog.climate)],
  { seed },
);
const out: Record<string, unknown> = {
  seed,
  catalogLoaded: catalog !== undefined,
  persistedRegime: state.climate?.regime ?? null,
};

function floweringCorn(day: number): CropStand {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      upperTempC: 30,
      gddTarget: 1425,
      plantingDay: day - 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit: 'bu',
    }),
    gddAccrued: 600,
    stage: 'flowering',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 460,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  } as CropStand;
}

function settleDay(day: number) {
  const scenario = {
    ...state,
    climate: state.climate,
    clock: clockAtTick((day - 1) * 4 + 3),
    fields: state.fields.map((candidate, index) =>
      index === 0 ? { ...candidate, cropStand: floweringCorn(day) } : candidate,
    ),
  };
  const result = runTick(scenario, [createAgronomySystem(10)], { seed });
  return result.fields[0]?.cropStand;
}

const cases: unknown[] = [];
for (const day of [96, 136, 143, 150, 151, 159, 160, 162]) {
  const uplift = heatSpikeUpliftForDay(seed, day);
  const regional = weatherForRunDay({ seed, climate: state.climate, yearIndex: 0, day });
  const field0 = state.fields[0]!;
  const local = weatherForField({
    seed,
    ...(state.climate === undefined ? {} : { climate: state.climate }),
    yearIndex: 0,
    day,
    fieldId: field0.id,
    profile: fieldWeatherProfileForField(field0),
    regional,
  });
  const heatGroup = { crop: 'corn' as const, stage: 'VT_R1' };
  const baseTMax = Math.round((local.tMaxC - uplift) * 10) / 10;
  const noSpike = evaluateCropKillGates({
    stage: 'flowering',
    cropId: 'corn',
    phase: 'night',
    tMaxC: baseTMax,
    heatGroup,
    floweringHotDays: 0,
  });
  const withSpike = evaluateCropKillGates({
    stage: 'flowering',
    cropId: 'corn',
    phase: 'night',
    tMaxC: local.tMaxC,
    heatGroup,
    floweringHotDays: 0,
  });
  const settled = settleDay(day);
  const cum = settled?.cumulativeQuality ?? 0;
  const tw = grainTestWeightBand('corn', cum);
  cases.push({
    day,
    month: weatherMonthForRunDay(day),
    upliftC: uplift,
    regionalTMaxC: regional.tMaxC,
    localTMaxC: local.tMaxC,
    noSpikeTMaxC: baseTMax,
    noSpikeFactor: noSpike.floweringHeatFactor,
    noSpikeHotDays: noSpike.floweringHotDays,
    withSpikeFactor: withSpike.floweringHeatFactor,
    withSpikeHotDays: withSpike.floweringHotDays,
    withSpikeKillCause: withSpike.killCause,
    settled: {
      stage: settled?.stage,
      deathCause: settled?.deathCause ?? null,
      floweringHotDays: settled?.floweringHotDays ?? null,
      dailyQuality: settled?.dailyQuality,
      cumulativeQuality: cum,
      testWeightLbPerBu: tw.testWeightLbPerBu,
      grade: harvestGradeForCrop({
        cropId: 'corn',
        moisturePct: 15.5,
        testWeightLbPerBu: tw.testWeightLbPerBu,
        gradeCeilingPct: 100,
        minTestWeightLbPerBu: tw.minTestWeightLbPerBu,
      }),
    },
  });
}
out.spikeDayCases = cases;

// Direct grade crossing: cumulative quality near the US No. 1 test-weight floor.
const qs = [0.60, 0.66, 0.67, 0.72, 0.80];
out.gradeCurve = qs.map((q) => {
  const tw = grainTestWeightBand('corn', q);
  return {
    cumulativeQuality: q,
    testWeightLbPerBu: tw.testWeightLbPerBu,
    grade: harvestGradeForCrop({
      cropId: 'corn',
      moisturePct: 15.5,
      testWeightLbPerBu: tw.testWeightLbPerBu,
      gradeCeilingPct: 100,
      minTestWeightLbPerBu: tw.minTestWeightLbPerBu,
    }),
  };
});

console.log(JSON.stringify(out, null, 2));
