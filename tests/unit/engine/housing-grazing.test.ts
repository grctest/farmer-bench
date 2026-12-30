/** Housing & grazing acceptance (Agent G, W2-G2 lane: G5–G8 scope).
 *
 * Owns: rotation/paddocks via `engine/grazing.ts`, per-pen manure volumes,
 * catalog SKUs, and this fixture file. Does NOT touch `engine/housing.ts`
 * structure (Agent G1 owns it).
 *
 * Acceptance gates: overgraze → degrade → recover; frozen water blocks
 * (thirst preserved); the 60+60 pair fixture diverges with correct
 * combined NAV. Per-pen manure flows into E's frozen `applyManureToZones`
 * signature; winter switchover follows housing (heaters vs ice labor).
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  checkRotation,
  grazePaddock,
  isPastureGrowingSeason,
  OVERGRAZE_CEILING_FACTOR,
  PADDOCK_REST_DAYS_REQUIRED,
  type PaddockState,
  paddockGrowthKgHa,
  paddockWaterShare,
  penManureKgPerDay,
  penManureZoneSpread,
  restPaddock,
  runHousingPairFixture,
  winterRationForHousing,
} from '../../../src/farmbench/engine/grazing.ts';
import {
  dailyBeddingKg,
  grazingDaysAvailable,
} from '../../../src/farmbench/engine/housing-grazing.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  applyManureToZones,
  type ZonePlot,
} from '../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';

/** Fresh paddock: 10 acres, full ceiling, eligible for entry. */
function freshPaddock(overrides?: Partial<PaddockState>): PaddockState {
  return {
    id: 'P-01',
    acres: 10,
    forageKgHa: 2_000,
    forageCeilingKgHa: 2_500,
    forageCeilingMaxKgHa: 2_500,
    restDays: PADDOCK_REST_DAYS_REQUIRED,
    residualCm: 12,
    parasiteLoad: 0.1,
    fenceOk: true,
    waterHeated: false,
    ...overrides,
  };
}

function zone(id: string, acres: number): ZonePlot {
  return { id, acres, soil: createSoil('silt_loam') };
}

// @lat: [[unit-engine#Engine unit tests#rotation: overgraze degrades, rest recovers]]
describe('rotation: overgraze degrades, rest recovers', () => {
  test('continuous heavy grazing degrades the ceiling; long rest restores it', () => {
    const demand = {
      head: 40,
      auPerHead: 1,
      dailyForageKgPerAu: 12,
      days: 30,
    };
    const grazed = grazePaddock(freshPaddock(), demand);
    expect(grazed.overgrazed).toBe(true);
    expect(grazed.intakeKg).toBeLessThan(grazed.demandKg);
    expect(grazed.paddock.forageCeilingKgHa).toBeCloseTo(
      2_500 * OVERGRAZE_CEILING_FACTOR,
      6,
    );
    expect(grazed.paddock.restDays).toBe(0);
    expect(grazed.paddock.parasiteLoad).toBeGreaterThan(0.1);

    // Short rest regrows but does not recover the ceiling.
    const short = restPaddock(grazed.paddock, {
      days: 10,
      cropYearDay: 150,
    });
    expect(short.paddock.restDays).toBe(10);
    expect(short.recovered).toBe(false);
    expect(short.paddock.forageCeilingKgHa).toBe(
      grazed.paddock.forageCeilingKgHa,
    );

    // Full rest past the requirement recovers ceiling toward max.
    const long = restPaddock(short.paddock, { days: 30, cropYearDay: 160 });
    expect(long.recovered).toBe(true);
    expect(long.paddock.forageCeilingKgHa).toBeGreaterThan(
      grazed.paddock.forageCeilingKgHa,
    );
    expect(long.paddock.forageKgHa).toBeGreaterThan(short.paddock.forageKgHa);
    expect(long.paddock.parasiteLoad).toBeLessThan(grazed.paddock.parasiteLoad);
  });

  test('pasture stalls in winter: no growth outside Mar–Oct', () => {
    expect(isPastureGrowingSeason(100)).toBe(true);
    expect(isPastureGrowingSeason(245)).toBe(true);
    expect(isPastureGrowingSeason(246)).toBe(false);
    expect(isPastureGrowingSeason(300)).toBe(false);
    expect(
      paddockGrowthKgHa({
        cropYearDay: 300,
        rainMm: 25,
        nitrogenKgHa: 60,
        ceilingKgHa: 2_500,
      }),
    ).toBe(0);
    expect(
      paddockGrowthKgHa({
        cropYearDay: 150,
        rainMm: 25,
        nitrogenKgHa: 60,
        ceilingKgHa: 2_500,
      }),
    ).toBeGreaterThan(0);
  });

  test('grazing days convert pasture acres to hectares', () => {
    const days = grazingDaysAvailable(
      { acres: 10, forageKgHa: 1_000, growthStage: 'peak' },
      { head: 5, animalUnitPerHead: 1, dailyForageKgPerAu: 10 },
      50,
    );
    expect(days).toBeCloseTo((10 * 0.40468564224 * 1_000 * 0.5) / 50, 9);
  });
});

// @lat: [[unit-engine#Engine unit tests#rotation blocks: fence, frozen water, rest]]
describe('rotation blocks: fence, frozen water, rest', () => {
  test('fence down, frozen water, and short rest each refuse with its code', () => {
    expect(
      checkRotation(freshPaddock({ fenceOk: false }), { tMinC: 10 }),
    ).toMatchObject({ ok: false, code: 'FENCE_DOWN' });
    expect(checkRotation(freshPaddock(), { tMinC: -12 })).toMatchObject({
      ok: false,
      code: 'WATER_FROZEN',
    });
    expect(
      checkRotation(freshPaddock({ restDays: 5 }), { tMinC: 10 }),
    ).toMatchObject({ ok: false, code: 'PASTURE_REST_REQUIRED' });
    // Heated water holds at -12 C: no freeze block.
    expect(
      checkRotation(freshPaddock({ waterHeated: true }), { tMinC: -12 }),
    ).toEqual({ ok: true });
    expect(checkRotation(freshPaddock(), { tMinC: 10 })).toEqual({ ok: true });
  });

  test('frozen water cuts the usable share: thirst is preserved, never replaced', () => {
    expect(paddockWaterShare({ tMinC: 10, waterHeated: false })).toBe(1);
    expect(paddockWaterShare({ tMinC: -20, waterHeated: true })).toBe(1);
    const frozen = paddockWaterShare({ tMinC: -12, waterHeated: false });
    expect(frozen).toBeLessThan(1);
    expect(frozen).toBeGreaterThanOrEqual(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#winter switchover per housing]]
describe('winter switchover per housing', () => {
  test('winter moves ruminants to hay/silage and peaks bedding; summer needs none', () => {
    const winter = winterRationForHousing({
      speciesId: 'beef_cow_calf',
      housing: 'range',
      cropYearDay: 300,
      tMinC: -8,
    });
    expect(winter.winterActive).toBe(true);
    expect(winter.hayKgPerHeadDay).toBeGreaterThan(0);
    expect(winter.silageKgPerHeadDay).toBeGreaterThan(0);
    expect(winter.beddingKgPerHeadDay).toBeCloseTo(dailyBeddingKg(1) * 1.5, 9);
    expect(winter.frozenWaterFraction).toBeGreaterThan(0);
    expect(winter.iceBreakingHoursPerDay).toBe(1);

    const summer = winterRationForHousing({
      speciesId: 'beef_cow_calf',
      housing: 'range',
      cropYearDay: 150,
      tMinC: 18,
    });
    expect(summer.winterActive).toBe(false);
    expect(summer.hayKgPerHeadDay).toBe(0);
    expect(summer.silageKgPerHeadDay).toBe(0);
    expect(summer.beddingKgPerHeadDay).toBeCloseTo(dailyBeddingKg(1), 9);
    expect(summer.iceBreakingHoursPerDay).toBe(0);
  });

  test('heated troughs stay unfrozen; confinement alone never implies heat', () => {
    const heated = winterRationForHousing({
      speciesId: 'dairy_cow',
      housing: 'confined',
      cropYearDay: 300,
      tMinC: -10,
      waterHeated: true,
    });
    expect(heated.frozenWaterFraction).toBe(0);
    expect(heated.iceBreakingHoursPerDay).toBe(0);
    // Cold still lifts the ration below 0 C.
    expect(heated.hayKgPerHeadDay).toBeGreaterThan(8);
    // A confined barn without a trough heater freezes exactly like open ground.
    const confinedUnheated = winterRationForHousing({
      speciesId: 'dairy_cow',
      housing: 'confined',
      cropYearDay: 300,
      tMinC: -10,
    });
    expect(confinedUnheated.frozenWaterFraction).toBeGreaterThan(0.5);
    expect(confinedUnheated.iceBreakingHoursPerDay).toBe(1);
    const range = winterRationForHousing({
      speciesId: 'dairy_cow',
      housing: 'range',
      cropYearDay: 300,
      tMinC: -10,
    });
    expect(range.frozenWaterFraction).toBeGreaterThan(0.5);
    expect(range.coldUpliftPct).toBe(12);
  });
});

// @lat: [[unit-engine#Engine unit tests#per-pen manure volumes into E zone spread]]
describe('per-pen manure volumes into E zone spread', () => {
  test('confined pens capture nearly all manure; range drops most on pasture', () => {
    expect(
      penManureKgPerDay({ speciesId: 'layer', head: 60, housing: 'confined' }),
    ).toBeCloseTo(60 * 0.025 * 0.95, 9);
    expect(
      penManureKgPerDay({ speciesId: 'layer', head: 60, housing: 'range' }),
    ).toBeCloseTo(60 * 0.025 * 0.3, 9);
    expect(
      penManureKgPerDay({
        speciesId: 'dairy_cow',
        head: 40,
        housing: 'confined',
      }),
    ).toBeCloseTo(40 * 25 * 0.95, 9);
    expect(() =>
      penManureKgPerDay({ speciesId: 'llama', head: 10, housing: 'range' }),
    ).toThrow(TypeError);
  });

  test('pen volume spreads zone-scoped through E frozen signature with ban + setback gates', () => {
    const plan = penManureZoneSpread({
      speciesId: 'layer',
      head: 60,
      housing: 'confined',
      storageDays: 30,
      fieldId: 'F-001',
      workOrderId: 'WO-MANURE-1',
      targetZoneIds: ['z1'],
      targetAcres: 10,
      fieldAcres: 20,
      applicationMethod: 'immediate_incorporation',
      yearIndex: 0,
      day: 300,
      distanceToWaterM: 5,
    });
    expect(plan.spreadInput.manureKg).toBeCloseTo(60 * 0.025 * 0.95 * 30, 9);
    expect(plan.winterBan).toBe(true);
    expect(plan.setbackBreach).toBe(true);
    expect(plan.warnings).toContain('winter_ban:Dec21-Apr1_efficacy_halved');

    const zones = [zone('z1', 10), zone('z2', 10)];
    const applied = applyManureToZones(zones, plan.spreadInput);
    expect(applied.log).toHaveLength(1);
    expect(applied.log[0]).toMatchObject({
      zoneId: 'z1',
      fieldId: 'F-001',
      kind: 'manure',
    });
    expect(applied.winterBan).toBe(true);
    expect(applied.setbackBreach).toBe(true);
    // Only the targeted zone gains organic matter; the neighbor is untouched.
    expect(applied.zones[0]?.soil.organicMatterPct).toBeGreaterThan(
      zones[0]?.soil.organicMatterPct ?? 0,
    );
    expect(applied.zones[1]?.soil.organicMatterPct).toBe(
      zones[1]?.soil.organicMatterPct,
    );

    const frozenPlan = penManureZoneSpread({
      speciesId: 'layer',
      head: 60,
      housing: 'confined',
      storageDays: 30,
      fieldId: 'F-001',
      workOrderId: 'WO-MANURE-2',
      targetZoneIds: ['z1'],
      targetAcres: 10,
      fieldAcres: 20,
      applicationMethod: 'immediate_incorporation',
      yearIndex: 0,
      day: 100,
      groundFrozen: true,
    });
    expect(frozenPlan.winterBan).toBe(false);
    expect(frozenPlan.warnings).toContain(
      'ground_block:frozen_or_saturated_do_not_spread',
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#catalog SKUs: housing, fence, heaters, bedding]]
describe('catalog SKUs: housing, fence, heaters, bedding', () => {
  test('housing product category loads with costs and capacities', async () => {
    const catalog = await loadCatalogBundle();
    const byId = new Map(
      catalog.products.products.map((product) => [product.id, product]),
    );
    for (const sku of [
      'paddock-fence-kit',
      'range-shelter-mobile',
      'water-heater-trough',
      'wood-shavings-bedding',
    ]) {
      expect(byId.has(sku)).toBe(true);
    }
    expect(byId.get('paddock-fence-kit')?.base_price.amount_cents).toBe(45_000);
    expect(byId.get('water-heater-trough')?.base_price.amount_cents).toBe(
      8_500,
    );
    expect(byId.get('range-shelter-mobile')?.base_price.amount_cents).toBe(
      120_000,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#acceptance gate: 60 free-range + 60 indoor pair fixture]]
describe('acceptance gate: 60 free-range + 60 indoor pair fixture', () => {
  test('same feed diverges in mortality, cost, and egg grade', () => {
    const fixture = runHousingPairFixture({
      days: 30,
      raidNights: 3,
      outbreakNights: 3,
    });
    // Free-range takes the fox leg: 2 + 2 + 2 head over three raid nights.
    expect(fixture.range.mortalityHead).toBeCloseTo(6, 6);
    expect(fixture.range.endHead).toBeCloseTo(54, 6);
    // Indoor takes the outbreak leg: fractional expected loss, never zero-gated.
    expect(fixture.confined.mortalityHead).toBeGreaterThan(0);
    expect(fixture.confined.mortalityHead).toBeLessThan(1);
    expect(fixture.range.mortalityHead).toBeGreaterThan(
      fixture.confined.mortalityHead,
    );
    // Grade story: premium dozens vs standard dozens.
    expect(fixture.range.eggGrade).toContain('free-range');
    expect(fixture.confined.eggGrade).toContain('indoor');
    expect(fixture.range.eggGrade).not.toBe(fixture.confined.eggGrade);
    expect(fixture.range.eggRevenueCents).toBeGreaterThan(
      fixture.confined.eggRevenueCents,
    );
    // Cost story: indoor pays ventilation; range pays the foraging uplift.
    expect(fixture.confined.ventilationCostCents).toBeGreaterThan(0);
    expect(fixture.range.ventilationCostCents).toBe(0);
    expect(fixture.range.feedKg / 54).toBeGreaterThan(
      fixture.confined.feedKg / fixture.confined.endHead,
    );
    expect(fixture.diverged).toBe(true);
    // Combined NAV is the exact sum of the legs (additivity gate).
    expect(fixture.combinedNavContributionCents).toBe(
      fixture.range.navContributionCents +
        fixture.confined.navContributionCents,
    );
  });

  test('combined pair NAV reconciles through the real NAV function', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'housing-pair-nav', catalog });
    const base = run.state.livestock.find((herd) => herd.id === 'H-001');
    if (base === undefined) throw new Error('missing starting herd H-001');
    const rangeHerd = { ...base, id: 'H-RANGE-60', housing: 'range' as const };
    const houseHerd = {
      ...base,
      id: 'H-HOUSE-60',
      housing: 'confined' as const,
    };
    const pairState = {
      ...run.state,
      livestock: [rangeHerd, houseHerd],
    };
    const baseNav = computeNav(pairState);
    expect(baseNav.livestock).toBe(rangeHerd.valueCents + houseHerd.valueCents);

    const fixture = runHousingPairFixture({
      days: 30,
      raidNights: 3,
      outbreakNights: 3,
    });
    const headValueCents = 800;
    const rangeValue = Math.round(fixture.range.endHead * headValueCents);
    const confinedValue = Math.round(fixture.confined.endHead * headValueCents);
    const netCash =
      fixture.range.eggRevenueCents -
      fixture.range.feedCostCents -
      fixture.range.vetCostCents -
      fixture.range.ventilationCostCents +
      (fixture.confined.eggRevenueCents -
        fixture.confined.feedCostCents -
        fixture.confined.vetCostCents -
        fixture.confined.ventilationCostCents);
    const endState = {
      ...pairState,
      finance: {
        ...pairState.finance,
        cashCents: pairState.finance.cashCents + netCash,
      },
      livestock: [
        {
          ...rangeHerd,
          head: fixture.range.endHead,
          valueCents: rangeValue,
        },
        {
          ...houseHerd,
          head: fixture.confined.endHead,
          valueCents: confinedValue,
        },
      ],
    };
    const endNav = computeNav(endState);
    expect(endNav.livestock).toBe(rangeValue + confinedValue);
    expect(endNav.cash).toBe(baseNav.cash + netCash);
    expect(endNav.total).toBe(
      baseNav.total +
        (rangeValue + confinedValue - baseNav.livestock) +
        netCash,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#winter tick eats stored forage (baseline shift)]]
describe('winter tick eats stored forage (baseline shift)', () => {
  test('a winter dairy tick debits hay/silage and milks from stores', async () => {
    const { createLivestockSystem } = await import(
      '../../../src/farmbench/engine/livestock.ts'
    );
    const { buildStartingState } = await import(
      '../../../src/farmbench/engine/scenario.ts'
    );
    const catalog = await loadCatalogBundle();
    const base = buildStartingState(catalog);
    const withHay = (lots: typeof base.inventory) => ({
      ...base,
      clock: { yearIndex: 0, day: 300, phase: 'night' as const, ticks: 1 },
      inventory: [
        ...base.inventory,
        {
          id: 'W-HAY',
          productId: 'hay',
          quantity: 1000,
          unit: 'kg',
          valueCents: 18_000,
        },
        {
          id: 'W-SIL',
          productId: 'silage',
          quantity: 1000,
          unit: 'kg',
          valueCents: 6_000,
        },
        ...lots,
      ],
      livestock: [
        {
          id: 'H-W01',
          speciesId: 'dairy_cow',
          head: 2,
          valueCents: 400_000,
          feedReserveKg: 0,
          feedReserveValueCents: 0,
          waterReserveL: 2000,
          healthPct: 100,
          productUnits: 0,
          manureKg: 0,
          lactationDay: 150,
          scc: 100,
          mastitis: 0,
          milkingsPerDay: 2 as const,
          housing: 'confined' as const,
        },
      ],
    });
    const system = createLivestockSystem(catalog.animals);
    const fed = system.run(withHay([]), {
      completedClock: {
        yearIndex: 0,
        day: 300,
        phase: 'night' as const,
        ticks: 1,
      },
      seed: 'winter-grazing-tick',
    }) as typeof base;
    const hayAfter =
      fed.inventory.find((lot) => lot.id === 'W-HAY')?.quantity ?? 0;
    const silageAfter =
      fed.inventory.find((lot) => lot.id === 'W-SIL')?.quantity ?? 0;
    expect(hayAfter).toBeLessThan(1000);
    expect(silageAfter).toBeLessThan(1000);
    const herd = fed.livestock.find((herd) => herd.id === 'H-W01');
    // Stored-forage winter baselines exceed the summer ration draw, and the
    // topped-up bin milks despite starting empty.
    expect(herd?.productUnits ?? 0).toBeGreaterThan(0);
    const unfed = system.run(
      {
        ...withHay([]),
        inventory: withHay([]).inventory.filter(
          (lot) => lot.productId !== 'hay' && lot.productId !== 'silage',
        ),
      },
      {
        completedClock: {
          yearIndex: 0,
          day: 300,
          phase: 'night' as const,
          ticks: 1,
        },
        seed: 'winter-grazing-tick',
      },
    ) as typeof base;
    const unfedHerd = unfed.livestock.find((herd) => herd.id === 'H-W01');
    expect(unfedHerd?.productUnits ?? 0).toBeLessThan(herd?.productUnits ?? 0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(OVERGRAZE_CEILING_FACTOR).not.toBeAny();
expectTypeOf(PADDOCK_REST_DAYS_REQUIRED).not.toBeAny();
expectTypeOf(applyManureToZones).not.toBeAny();
expectTypeOf(checkRotation).not.toBeAny();
expectTypeOf(computeNav).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSoil).not.toBeAny();
expectTypeOf(dailyBeddingKg).not.toBeAny();
expectTypeOf(grazePaddock).not.toBeAny();
expectTypeOf(isPastureGrowingSeason).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(paddockGrowthKgHa).not.toBeAny();
expectTypeOf(paddockWaterShare).not.toBeAny();
expectTypeOf(penManureKgPerDay).not.toBeAny();
expectTypeOf(penManureZoneSpread).not.toBeAny();
expectTypeOf(restPaddock).not.toBeAny();
expectTypeOf(runHousingPairFixture).not.toBeAny();
expectTypeOf(winterRationForHousing).not.toBeAny();
