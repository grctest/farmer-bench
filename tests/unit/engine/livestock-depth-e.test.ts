/** Reserve quality, freezing, condition and mortality. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadRealismCatalogs } from '../../../src/farmbench/catalog/realism.ts';
import {
  grazingDaysAvailable,
  overstockingConditionPenalty,
  overstockingMortalityUplift,
  silageQualityScore,
  stockingDensityAuHa,
} from '../../../src/farmbench/engine/housing-grazing.ts';
import {
  mortalityCheck,
  updateLivestock,
} from '../../../src/farmbench/engine/livestock.ts';
import {
  advanceHerdDisease,
  clearHerdDisease,
  herdQuarantined,
  vaccinateHerd,
} from '../../../src/farmbench/engine/livestock-disease.ts';
import {
  DEFAULT_SELECTION_GOALS,
  expectedProgeny,
  inbreedingCoefficient,
  projectHerdStructure,
  replacementRate,
  selectionIndex,
  selectMatings,
} from '../../../src/farmbench/engine/livestock-genetics.ts';
import {
  advanceReproduction,
  ageClassForAge,
  feedConversionAtWeight,
  projectAgeStructure,
  REPRODUCTION_CURVES,
  SPECIES_GROWTH_CURVES,
  speciesStageReport,
  weightAtAgeKg,
} from '../../../src/farmbench/engine/livestock-growth.ts';
import {
  auctionBidsFromPrice,
  auctionSale,
  processorDeliveryAcceptance,
  processorDeliverySlots,
} from '../../../src/farmbench/engine/livestock-processing.ts';
import {
  conditionDrift,
  dailyMortality,
  feedQualityFromValue,
  reserveQualityReport,
  waterFreezeFraction,
  waterQualityFromTest,
} from '../../../src/farmbench/engine/livestock-reserves.ts';
import type { HerdState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#reserve quality, freezing, condition and mortality]]
describe('reserve quality, freezing, condition and mortality', () => {
  test('cheap feed and frozen water reduce usable reserves', () => {
    expect(feedQualityFromValue(10)).toBeLessThan(feedQualityFromValue(45));
    expect(waterQualityFromTest(10, 0.2)).toBeGreaterThan(
      waterQualityFromTest(160, 6),
    );
    expect(waterFreezeFraction(10)).toBe(0);
    expect(waterFreezeFraction(-20)).toBe(1);
    expect(waterFreezeFraction(-20, true)).toBe(0);
    expect(waterFreezeFraction(-8)).toBeGreaterThan(0.5);
  });

  test('reserve report flags frozen water and short coverage', () => {
    const report = reserveQualityReport({
      feedReserveKg: 100,
      feedReserveValueCents: 1_000,
      waterReserveL: 80,
      tMinC: -12,
      dailyFeedKg: 100,
      dailyWaterL: 40,
    });
    expect(report.feedQuality).toBeLessThan(1);
    expect(report.frozenWaterFraction).toBeGreaterThan(0);
    expect(report.usableWaterL).toBeLessThan(80);
    expect(report.alerts).toContain('water frozen');
    expect(report.alerts).toContain('feed under one day');
  });

  test('condition drifts down under shortfall and up when fed and healthy', () => {
    const poor = conditionDrift({
      conditionScore: 3,
      feedSufficiency: 0.5,
      waterSufficiency: 0.5,
      healthPct: 60,
    });
    expect(poor.conditionScore).toBeLessThan(3);
    expect(poor.healthDelta).toBeLessThan(0);
    expect(poor.reasons).toContain('feed shortfall');
    const good = conditionDrift({
      conditionScore: 3,
      feedSufficiency: 1,
      waterSufficiency: 1,
      healthPct: 95,
    });
    expect(good.conditionScore).toBeGreaterThan(3);
  });

  test('daily mortality rises monotonically with starvation and disease', () => {
    const healthy = dailyMortality({
      head: 100,
      conditionScore: 4,
      healthPct: 100,
      feedSufficiency: 1,
      waterSufficiency: 1,
    });
    const starved = dailyMortality({
      head: 100,
      conditionScore: 1.5,
      healthPct: 30,
      feedSufficiency: 0,
      waterSufficiency: 0,
      thermalStress: 1,
      overcrowding: 1.2,
      diseaseSeverity: 0.8,
      ageClass: 'young',
    });
    expect(starved.rate).toBeGreaterThan(healthy.rate);
    expect(starved.headLost).toBeGreaterThanOrEqual(healthy.headLost);
    expect(starved.causes).toContain('water');
  });

  test('mortalityCheck stub is now a real helper', () => {
    const lost = mortalityCheck({
      id: 'H-X',
      speciesId: 'layer',
      head: 100,
      feedReserveKg: 0,
      waterReserveL: 0,
      healthPct: 35,
      ageDays: 100,
      conditionScore: 1.5,
      reproductionStatus: 'open',
    });
    expect(lost).toBeGreaterThan(0);
  });
  test('frozen water and poor feed cut livestock production in the daily update', () => {
    const group = {
      id: 'H-QUAL',
      speciesId: 'layer',
      head: 100,
      feedReserveKg: 100,
      feedReserveValueCents: 3_000,
      waterReserveL: 100,
      healthPct: 100,
      productUnits: 0,
    };
    const base = {
      feedKgPerHead: 1,
      waterLPerHead: 0.5,
      mortalityRate: 0,
      productUnitsPerHead: 2,
    };
    const normal = updateLivestock(group, base);
    const frozen = updateLivestock(group, { ...base, waterAvailability: 0.25 });
    const poorFeed = updateLivestock(group, { ...base, feedQuality: 0.5 });
    expect(frozen.productUnits ?? 0).toBeLessThan(normal.productUnits ?? 0);
    expect(poorFeed.productUnits ?? 0).toBeLessThan(normal.productUnits ?? 0);
    expect(frozen.healthPct).toBeLessThanOrEqual(normal.healthPct);
  });
});

// @lat: [[unit-engine#Engine unit tests#species curves, age classes and reproduction]]
describe('species curves, age classes and reproduction', () => {
  test('age classes follow the species time to market', () => {
    expect(ageClassForAge('broiler', 1)).toBe('neonate');
    expect(ageClassForAge('broiler', 20)).toBe('grower');
    expect(ageClassForAge('broiler', 70)).toBe('mature');
    expect(ageClassForAge('feedlot', 100)).toBe('grower');
    expect(weightAtAgeKg('feedlot', 0)).toBe(
      SPECIES_GROWTH_CURVES['feedlot']?.birthWeightKg ?? 0,
    );
  });

  test('growth curve reaches market weight and FCR rises with weight', () => {
    const curve = SPECIES_GROWTH_CURVES['swine'];
    if (curve === undefined) throw new Error('missing swine curve');
    expect(weightAtAgeKg('swine', curve.daysToMarket)).toBeCloseTo(
      curve.marketWeightKg,
      3,
    );
    expect(feedConversionAtWeight('swine', 120)).toBeGreaterThan(
      feedConversionAtWeight('swine', 10),
    );
    const report = speciesStageReport('swine', 60, 60);
    expect(report.ageClass).toBe('grower');
    expect(report.daysToMarket).toBeGreaterThan(0);
    expect(report.matureWeightKg).toBeGreaterThan(curve.marketWeightKg);
  });

  test('reproduction transitions use species gestation and litter size', () => {
    const sow = REPRODUCTION_CURVES['sow'];
    if (sow === undefined) throw new Error('missing sow curve');
    let stage = advanceReproduction({
      species: 'sow',
      stage: 'open',
      daysBred: 0,
      ageDays: 400,
      conditionScore: 3,
    });
    expect(stage.stage).toBe('bred');
    stage = advanceReproduction({
      species: 'sow',
      stage: 'pregnant',
      daysBred: sow.gestationDays - 1,
      ageDays: 400,
      conditionScore: 3,
    });
    expect(stage.calvedHead).toBe(10);
    expect(stage.stage).toBe('lactating');
    const tooYoung = advanceReproduction({
      species: 'cow',
      stage: 'open',
      daysBred: 0,
      ageDays: 100,
      conditionScore: 3,
    });
    expect(tooYoung.stage).toBe('open');
  });

  test('replacement and age-structure projection preserve bounded cohorts', () => {
    const rows = projectAgeStructure({
      speciesId: 'dairy_cow',
      breedingFemales: 40,
      replacementRate: 0.3,
      years: 2,
    });
    expect(rows).toHaveLength(3);
    expect(rows[0]?.breedingFemales).toBe(40);
    expect(rows[2]?.breedingFemales).toBeGreaterThan(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#genetics and herd structure]]
describe('genetics and herd structure', () => {
  const sire = {
    id: 'S1',
    role: 'sire' as const,
    speciesId: 'beef_cow_calf',
    ageDays: 900,
    conditionScore: 4,
    epds: { weaning_weight: 30, calving_ease: 4, milk: 10 },
    ancestors: ['A1', 'A2'],
  };
  const dam = {
    id: 'D1',
    role: 'dam' as const,
    speciesId: 'beef_cow_calf',
    ageDays: 800,
    conditionScore: 3,
    epds: { weaning_weight: 20, calving_ease: 2, milk: 5 },
    ancestors: ['A2', 'A3'],
  };

  test('selection index and EPDs combine parents', () => {
    const progeny = expectedProgeny(sire.epds, dam.epds);
    expect(progeny.weaning_weight).toBe(25);
    expect(
      selectionIndex(
        progeny,
        DEFAULT_SELECTION_GOALS['beef_cow_calf']?.traitWeights ?? {},
      ),
    ).toBeGreaterThan(0);
    expect(
      inbreedingCoefficient(sire.ancestors, dam.ancestors),
    ).toBeGreaterThan(0);
  });

  test('matings reject inbreeding and rank accepted pairs', () => {
    const recs = selectMatings({
      sires: [sire],
      dams: [dam],
      goal: DEFAULT_SELECTION_GOALS['beef_cow_calf'] ?? {
        traitWeights: { weaning_weight: 1 },
      },
    });
    expect(recs).toHaveLength(1);
    expect(recs[0]?.accepted).toBe(false);
    expect(recs[0]?.reasons).toContain('inbreeding above ceiling');
  });

  test('replacement rate and herd projection are bounded', () => {
    const rate = replacementRate({ cullRate: 0.2, mortalityRate: 0.05 });
    expect(rate).toBeCloseTo(0.25, 5);
    const projection = projectHerdStructure({
      cohorts: [
        { ageYears: 0, head: 10 },
        { ageYears: 1, head: 30 },
        { ageYears: 2, head: 20 },
      ],
      annualCullRate: 0.25,
      years: 2,
    });
    expect(projection).toHaveLength(3);
    expect(projection[2]?.every((cohort) => cohort.head >= 0)).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#grazing and overstocking acceptance]]
describe('grazing and overstocking acceptance', () => {
  test('overstocking raises condition and mortality penalties', () => {
    expect(overstockingConditionPenalty(1, 1)).toBe(0);
    const penalty = overstockingConditionPenalty(2, 1);
    expect(penalty).toBeGreaterThan(0);
    expect(overstockingMortalityUplift(2, 1)).toBeGreaterThan(0);
    const density = stockingDensityAuHa(
      { head: 40, animalUnitPerHead: 1, dailyForageKgPerAu: 12 },
      10,
    );
    expect(density).toBeGreaterThan(0);
  });

  test('grazing days fall as stocking rises and silage quality is bounded', () => {
    const pasture = {
      acres: 20,
      forageKgHa: 2_000,
      growthStage: 'peak' as const,
    };
    const light = grazingDaysAvailable(pasture, {
      head: 10,
      animalUnitPerHead: 1,
      dailyForageKgPerAu: 12,
    });
    const heavy = grazingDaysAvailable(pasture, {
      head: 40,
      animalUnitPerHead: 1,
      dailyForageKgPerAu: 12,
    });
    expect(light).toBeGreaterThan(heavy);
    expect(silageQualityScore(65, 20)).toBeGreaterThan(
      silageQualityScore(80, 2),
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#auction and processor delivery flows]]
describe('auction and processor delivery flows', () => {
  test('auction respects reserve, commission and shrink', () => {
    const bids = auctionBidsFromPrice({
      head: 10,
      priceCentsPerHead: 100_000,
      seedDraws: [0.9, 0.1, 0.5],
    });
    const result = auctionSale({
      head: 10,
      bids,
      reserveCentsPerHead: 90_000,
      commissionBps: 200,
      shrinkPct: 2,
    });
    expect(result.sold).toBe(true);
    expect(result.netCents).toBeLessThan(result.grossCents);
    const unsold = auctionSale({
      head: 10,
      bids,
      reserveCentsPerHead: 500_000,
    });
    expect(unsold.sold).toBe(false);
    expect(unsold.reason).toBe('RESERVE_NOT_MET');
  });

  test('processor slots queue when capacity is exceeded', () => {
    const plan = processorDeliverySlots({
      entries: [
        {
          id: 'H1',
          speciesId: 'feedlot',
          head: 400,
          readyDay: 10,
          welfareScore: 70,
        },
        {
          id: 'H2',
          speciesId: 'swine',
          head: 300,
          readyDay: 10,
          welfareScore: 70,
        },
      ],
      day: 10,
      dailyCapacityHead: 500,
      horizonDays: 1,
    });
    expect(plan.accepted).toHaveLength(1);
    expect(plan.queued).toHaveLength(1);
    expect(plan.capacityUsed).toBe(400);
  });

  test('delivery acceptance gates weight, welfare, quarantine and withdrawal', () => {
    const ok = processorDeliveryAcceptance({
      head: 10,
      avgWeightKg: 600,
      minWeightKg: 500,
      maxWeightKg: 700,
      welfareScore: 75,
    });
    expect(ok.accepted).toBe(true);
    expect(ok.priceMultiplier).toBeGreaterThan(1);
    const rejected = processorDeliveryAcceptance({
      head: 10,
      avgWeightKg: 400,
      minWeightKg: 500,
      maxWeightKg: 700,
      welfareScore: 30,
      quarantined: true,
      withdrawalActive: true,
    });
    expect(rejected.accepted).toBe(false);
    expect(rejected.reasons).toEqual(
      expect.arrayContaining(['quarantine', 'withdrawal', 'underweight']),
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#disease, biosecurity and calibration inputs]]
describe('disease, biosecurity and calibration inputs', () => {
  test('vaccination records accumulate and disease trend clears on treatment', () => {
    let herd: HerdState = {
      id: 'H-DZ',
      speciesId: 'swine',
      head: 20,
      valueCents: 100_000,
      healthPct: 90,
    };
    herd = vaccinateHerd(herd, 'respiratory', { day: 10, yearIndex: 0 });
    herd = vaccinateHerd(herd, 'enteric', { day: 20, yearIndex: 0 });
    expect(herd.vaccinations?.length).toBe(2);
    let infected: HerdState = {
      ...herd,
      disease: {
        pathogen: 'respiratory',
        severity: 0.5,
        daysRemaining: 2,
        quarantined: true,
      },
    };
    expect(herdQuarantined(infected)).toBe(true);
    const trend1 = advanceHerdDisease(infected, {
      seed: 'disease-trend',
      day: 30,
      yearIndex: 0,
      phase: 'night',
      densityRatio: 1.1,
      ranging: false,
    });
    expect(trend1.herd.disease?.severity ?? 1).toBeLessThan(0.5);
    infected = trend1.herd;
    const trend2 = advanceHerdDisease(infected, {
      seed: 'disease-trend',
      day: 31,
      yearIndex: 0,
      phase: 'night',
      densityRatio: 1.1,
      ranging: false,
    });
    expect(trend2.herd.disease).toBeUndefined();
    const cleared = clearHerdDisease({
      ...herd,
      disease: {
        pathogen: 'respiratory',
        severity: 0.2,
        daysRemaining: 5,
        quarantined: true,
      },
    });
    expect(herdQuarantined(cleared)).toBe(false);
  });

  test('husbandry and event calibration inputs are catalogued', async () => {
    const catalogs = await loadRealismCatalogs();
    const husbandry = catalogs.find(
      (catalog) => catalog.domain === 'husbandry',
    );
    const events = catalogs.find((catalog) => catalog.domain === 'events');
    expect(husbandry?.rules.length ?? 0).toBeGreaterThan(30);
    expect(events?.rules.length ?? 0).toBeGreaterThan(5);
    const ids = new Set(husbandry?.rules.map((rule) => rule.id));
    for (const id of [
      'livestock_feed_quality_floor',
      'livestock_condition_good_gain_per_day',
      'livestock_water_freeze_full_c',
      'livestock_litter_sow',
      'livestock_market_weight_feedlot_kg',
      'livestock_fcr_broiler',
      'livestock_overstock_condition_penalty_max',
      'apiary_honey_grade_a_moisture_pct',
      'livestock_genetics_max_inbreeding_pct',
    ]) {
      expect(ids.has(id)).toBe(true);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(DEFAULT_SELECTION_GOALS).not.toBeAny();
expectTypeOf(REPRODUCTION_CURVES).not.toBeAny();
expectTypeOf(SPECIES_GROWTH_CURVES).not.toBeAny();
expectTypeOf(advanceHerdDisease).not.toBeAny();
expectTypeOf(advanceReproduction).not.toBeAny();
expectTypeOf(ageClassForAge).not.toBeAny();
expectTypeOf(auctionBidsFromPrice).not.toBeAny();
expectTypeOf(auctionSale).not.toBeAny();
expectTypeOf(clearHerdDisease).not.toBeAny();
expectTypeOf(conditionDrift).not.toBeAny();
expectTypeOf(dailyMortality).not.toBeAny();
expectTypeOf(expectedProgeny).not.toBeAny();
expectTypeOf(feedConversionAtWeight).not.toBeAny();
expectTypeOf(feedQualityFromValue).not.toBeAny();
expectTypeOf(grazingDaysAvailable).not.toBeAny();
expectTypeOf(herdQuarantined).not.toBeAny();
expectTypeOf(inbreedingCoefficient).not.toBeAny();
expectTypeOf(loadRealismCatalogs).not.toBeAny();
expectTypeOf(mortalityCheck).not.toBeAny();
expectTypeOf(overstockingConditionPenalty).not.toBeAny();
expectTypeOf(overstockingMortalityUplift).not.toBeAny();
expectTypeOf(processorDeliveryAcceptance).not.toBeAny();
expectTypeOf(processorDeliverySlots).not.toBeAny();
expectTypeOf(projectAgeStructure).not.toBeAny();
expectTypeOf(projectHerdStructure).not.toBeAny();
expectTypeOf(replacementRate).not.toBeAny();
expectTypeOf(reserveQualityReport).not.toBeAny();
expectTypeOf(selectMatings).not.toBeAny();
expectTypeOf(selectionIndex).not.toBeAny();
expectTypeOf(silageQualityScore).not.toBeAny();
expectTypeOf(speciesStageReport).not.toBeAny();
expectTypeOf(stockingDensityAuHa).not.toBeAny();
expectTypeOf(updateLivestock).not.toBeAny();
expectTypeOf(vaccinateHerd).not.toBeAny();
expectTypeOf(waterFreezeFraction).not.toBeAny();
expectTypeOf(waterQualityFromTest).not.toBeAny();
expectTypeOf(weightAtAgeKg).not.toBeAny();
