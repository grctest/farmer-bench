/**
 * Fixed-seed profit probe for the summer heat-spike farmer lens (prompt 79).
 * Does a fixed-seed spike year settle a real loss versus a same-seed
 * counterfactual with the seeded spike uplift removed?
 * Run: bun prompt_results/agent-environmental-readiness-v2/summer-heat-spike-farmer/probes/probe-profit.seed1.ts
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../../src/farmbench/engine/agronomy.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { grainTestWeightBand, harvestGradeForCrop } from '../../../../src/farmbench/engine/crop-quality.ts';
import { GRADE_DISCOUNTS } from '../../../../src/farmbench/engine/grade-discounts.ts';
import { createCropStand } from '../../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import {
  createClimateSystem,
  heatSpikeUpliftForDay,
} from '../../../../src/farmbench/engine/weather.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);
const light = {
  ...base,
  fields: base.fields.map(({ gridRef, zones, ...rest }: any) => rest),
};
const acres = base.fields[0]?.acres ?? 0;
const sys = [createClimateSystem(catalog.climate), createAgronomySystem(10)];
const PLANTING_DAY = 60;
const END_DAY = 186;

function freshState(): any {
  return {
    ...light,
    fields: light.fields.map((field: any, index: number) =>
      index === 0
        ? {
            ...field,
            seedbedPrepared: true,
            seedbedQuality: 1,
            cropStand: {
              ...createCropStand({
                cropId: 'corn',
                baseTempC: 10,
                upperTempC: 30,
                gddTarget: 1425,
                plantingDay: PLANTING_DAY,
                plantingYear: 0,
                populationFactor: 1,
                seedQuality: 1,
                soilClassMultiplier: 1,
                plantingFitness: 1,
                yieldPotentialPerAcre: 200,
                yieldUnit: 'bu',
              }),
              valuation: {
                kind: 'annual',
                referencePriceCentsPerUnit: 460,
                harvestCostCentsPerUnit: 100,
                expectedCutsPerYear: 1,
                standLifeYears: 1,
                establishmentCostCentsPerAcre: 0,
              },
            },
          }
        : field,
    ),
  };
}

function runVariant(cancelSpike: boolean): any {
  let state = freshState();
  const hotDays: { day: number; hot: number; tMaxC: number; upliftC: number }[] = [];
  let lastHot = 0;
  for (let tick = (PLANTING_DAY - 1) * 4; tick < END_DAY * 4; tick += 1) {
    const clock = clockAtTick(tick);
    const uplift = heatSpikeUpliftForDay(seed, clock.day);
    let next = { ...state, clock };
    if (cancelSpike && uplift > 0 && state.climate?.regime !== undefined) {
      const regime = state.climate.regime;
      const severity =
        regime.severity === 0 || regime.severity === undefined
          ? 1
          : regime.severity;
      next = {
        ...next,
        climate: {
          ...state.climate,
          regime: {
            ...regime,
            temperatureDeltaC: (regime.temperatureDeltaC ?? 0) - uplift / severity,
          },
        },
      };
    }
    state = runTick(next, sys, { seed });
    const stand = state.fields[0]?.cropStand;
    if ((stand?.floweringHotDays ?? 0) > lastHot) {
      lastHot = stand.floweringHotDays ?? 0;
      hotDays.push({
        day: clock.day,
        hot: lastHot,
        tMaxC: state.fields[0]?.cropStand?.stage === 'flowering'
          ? undefined as never
          : undefined as never,
        upliftC: uplift,
      } as any);
    }
  }
  const stand = state.fields[0]?.cropStand;
  const quality = stand?.cumulativeQuality ?? 0;
  const tw = grainTestWeightBand('corn', quality);
  const grade = harvestGradeForCrop({
    cropId: 'corn',
    moisturePct: 15.5,
    testWeightLbPerBu: tw.testWeightLbPerBu,
    gradeCeilingPct: 100,
    minTestWeightLbPerBu: tw.minTestWeightLbPerBu,
  });
  const discount = GRADE_DISCOUNTS[grade] ?? 0;
  const borrow = computeNav(state);
  return {
    stand: {
      stage: stand?.stage,
      deathCause: stand?.deathCause ?? null,
      cumulativeQuality: Math.round(quality * 10000) / 10000,
      floweringHotDays: stand?.floweringHotDays ?? 0,
      testWeightLbPerBu: tw.testWeightLbPerBu,
      grade,
    },
    expectedYieldBuPerAcre: Math.round(200 * quality * 100) / 100,
    indicativeRevenueCents: Math.round(200 * quality * acres * 460 * (1 - discount)),
    nav: {
      total: borrow.total,
      growingCrops: borrow.growingCrops,
      inventory: borrow.inventory,
      environmentalQuality: borrow.environmentalQuality ?? 0,
    },
    hotDays,
  };
}

const withSpike = runVariant(false);
const noSpikeCounterfactual = runVariant(true);

const keep = (x: any) => ({
  stand: x.stand,
  expectedYieldBuPerAcre: x.expectedYieldBuPerAcre,
  indicativeRevenueCents: x.indicativeRevenueCents,
  nav: x.nav,
  hotDays: x.hotDays.map((h: any) => ({ day: h.day, hot: h.hot, upliftC: h.upliftC })),
});

console.log(
  JSON.stringify(
    {
      seed,
      acres,
      plantingDay: PLANTING_DAY,
      windowEndDay: END_DAY,
      notes: [
        'The counterfactual cancels the seeded spike uplift by lowering the persisted regime temperatureDeltaC by uplift/severity on spike days. tMax matches the no-spike baseline exactly; tMin differs by ~0.1*uplift on those days.',
        'The paired run stops at the end of the summer spike window (day 186) so the spike-year outcome is compared before unrelated late-season frost.',
      ],
      withSpike: keep(withSpike),
      noSpikeCounterfactual: keep(noSpikeCounterfactual),
      delta: {
        cumulativeQuality:
          withSpike.stand.cumulativeQuality -
          noSpikeCounterfactual.stand.cumulativeQuality,
        expectedYieldBuPerAcre:
          withSpike.expectedYieldBuPerAcre - noSpikeCounterfactual.expectedYieldBuPerAcre,
        indicativeRevenueCents:
          withSpike.indicativeRevenueCents - noSpikeCounterfactual.indicativeRevenueCents,
        navTotalCents: withSpike.nav.total - noSpikeCounterfactual.nav.total,
        navGrowingCropsCents:
          withSpike.nav.growingCrops - noSpikeCounterfactual.nav.growingCrops,
      },
    },
    null,
    2,
  ),
);
