/** Crop catalog acceptance. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCropCatalog } from '../../../src/farmbench/catalog/crops.ts';
import {
  cropEconomicIndicators,
  grossRevenueCentsPerAcre,
  provenanceGaps,
  representativeMachineHoursPerHa,
  seedCostCentsPerAcre,
} from '../../../src/farmbench/catalog/economics.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { CROP_IDS } from '../../../src/farmbench/catalog/schemas.ts';
import {
  celsiusDaysToFahrenheitDays,
  fahrenheitDaysToCelsiusDays,
} from '../../../src/farmbench/core/units.ts';

const bundle = await loadCatalogBundle();
const cropCatalog = await loadCropCatalog();

const EXPECTED_YIELDS: Readonly<
  Record<string, { quantity: number; unit: string }>
> = {
  corn: { quantity: 220, unit: 'bu/ac' },
  corn_early: { quantity: 195, unit: 'bu/ac' },
  soybean: { quantity: 70, unit: 'bu/ac' },
  winter_wheat: { quantity: 80, unit: 'bu/ac' },
  oats: { quantity: 90, unit: 'bu/ac' },
  sorghum: { quantity: 110, unit: 'bu/ac' },
  sunflower: { quantity: 2200, unit: 'lb/ac' },
  canola: { quantity: 60, unit: 'bu/ac' },
  pumpkin: { quantity: 25000, unit: 'lb/ac' },
  dry_bean: { quantity: 2000, unit: 'lb/ac' },
  barley: { quantity: 95, unit: 'bu/ac' },
  potato: { quantity: 550, unit: 'cwt/ac' },
  sugar_beet: { quantity: 35, unit: 't/ac' },
  alfalfa: { quantity: 6, unit: 't/ac' },
  cover_mix: { quantity: 0, unit: 'none' },
  cut_flowers: { quantity: 12000, unit: 'bunch/ac' },
  sunflower_flowers: { quantity: 5400, unit: 'bunch/ac' },
};

const EXPECTED_PRICES: Readonly<
  Record<string, { amount_cents: number; unit: string; basis: string }>
> = {
  corn: { amount_cents: 460, unit: 'bu', basis: 'spot_reference' },
  corn_early: { amount_cents: 460, unit: 'bu', basis: 'spot_reference' },
  soybean: { amount_cents: 1150, unit: 'bu', basis: 'spot_reference' },
  winter_wheat: { amount_cents: 600, unit: 'bu', basis: 'spot_reference' },
  oats: { amount_cents: 400, unit: 'bu', basis: 'spot_reference' },
  sorghum: { amount_cents: 450, unit: 'bu', basis: 'spot_reference' },
  sunflower: { amount_cents: 25, unit: 'lb', basis: 'spot_reference' },
  canola: { amount_cents: 1050, unit: 'bu', basis: 'spot_reference' },
  pumpkin: { amount_cents: 4, unit: 'lb', basis: 'spot_reference' },
  dry_bean: { amount_cents: 35, unit: 'lb', basis: 'spot_reference' },
  barley: { amount_cents: 450, unit: 'bu', basis: 'feed_bid_reference' },
  potato: { amount_cents: 1200, unit: 'cwt', basis: 'contract_estimate' },
  sugar_beet: { amount_cents: 4800, unit: 't', basis: 'cooperative_contract' },
  alfalfa: { amount_cents: 15000, unit: 't', basis: 'spot_reference' },
  cover_mix: { amount_cents: 0, unit: 'none', basis: 'none' },
  cut_flowers: { amount_cents: 650, unit: 'bunch', basis: 'spot_reference' },
  sunflower_flowers: {
    amount_cents: 900,
    unit: 'bunch',
    basis: 'spot_reference',
  },
};

/** Crop by id. */
function cropById(id: string) {
  const crop = bundle.crops.crops.find((entry) => entry.id === id);
  if (crop === undefined) throw new Error(`missing crop ${id}`);
  return crop;
}

// @lat: [[unit-catalog#Catalog unit tests#crop catalog acceptance]]
describe('crop catalog acceptance', () => {
  test('canola planting window contains its optimal sub-window', () => {
    const canola = cropById('canola');
    expect(canola.planting.window).toEqual({
      start: { month: 3, day: 15 },
      end: { month: 4, day: 15 },
    });
    expect(canola.planting.optimal_window).toEqual({
      start: { month: 4, day: 1 },
      end: { month: 4, day: 15 },
    });
    // Planting windows are agronomic guidance, not action guards: the engine
    // accepts out-of-window planting and lets date/trafficability effects fail
    // the crop instead of rejecting the catalog or the agent's decision.
    for (const crop of cropCatalog.crops) {
      expect(crop.planting.window).toBeDefined();
    }
  });

  test('every optimal window sits inside its planting window', () => {
    for (const crop of bundle.crops.crops) {
      const optimal = crop.planting.optimal_window;
      if (optimal === null) continue;
      const window = crop.planting.window;
      const outerStart = { ...window.start };
      const outerEnd = { ...window.end };
      const startAfterOuter =
        optimal.start.month > outerStart.month ||
        (optimal.start.month === outerStart.month &&
          optimal.start.day >= outerStart.day);
      const endBeforeOuter =
        optimal.end.month < outerEnd.month ||
        (optimal.end.month === outerEnd.month &&
          optimal.end.day <= outerEnd.day);
      expect(startAfterOuter).toBe(true);
      expect(endBeforeOuter).toBe(true);
    }
  });

  test('yield ceilings and base prices match the published catalog table', () => {
    for (const crop of bundle.crops.crops) {
      const expectedYield = EXPECTED_YIELDS[crop.id];
      const expectedPrice = EXPECTED_PRICES[crop.id];
      if (expectedYield === undefined || expectedPrice === undefined) {
        throw new Error(`missing expected row for ${crop.id}`);
      }
      if (crop.id === 'cover_mix') {
        expect(crop.yield_ceiling).toBeNull();
        expect(crop.base_price).toBeNull();
        continue;
      }
      expect(crop.yield_ceiling).toMatchObject(expectedYield);
      expect(crop.base_price).toMatchObject(expectedPrice);
      expect(grossRevenueCentsPerAcre(crop)).toBeGreaterThan(0);
    }
  });

  test('all 17 crops report complete provenance and real seeding units', () => {
    expect(bundle.crops.crops).toHaveLength(17);
    expect(bundle.crops.crops.map((crop) => crop.id).sort()).toEqual(
      [...CROP_IDS].sort(),
    );
    for (const crop of bundle.crops.crops) {
      expect(provenanceGaps(crop).length).toBeGreaterThan(0);
      for (const entry of Object.values(crop.provenance)) {
        expect(entry.source.length).toBeGreaterThan(0);
        expect(entry.confidence.length).toBeGreaterThan(0);
      }
      expect(crop.planting.seed_rates.length).toBeGreaterThan(0);
      for (const rate of crop.planting.seed_rates) {
        expect(['seeds/ac', 'lb/ac', 'bu/ac']).toContain(rate.unit);
        expect(rate.quantity).toBeGreaterThan(0);
      }
      if (crop.planting.typical_final_stand_fraction !== null) {
        expect(crop.planting.typical_final_stand_fraction).toBeGreaterThan(0);
        expect(crop.planting.typical_final_stand_fraction).toBeLessThanOrEqual(
          1,
        );
      }
      if (crop.planting.fs25_reference_seed_rate !== null) {
        expect(['L/ha', 'seed_pieces/ha']).toContain(
          crop.planting.fs25_reference_seed_rate.unit,
        );
      }
      const seedCost = seedCostCentsPerAcre(crop, bundle.products);
      expect(seedCost).not.toBeNull();
      expect(seedCost ?? 0).toBeGreaterThan(0);
    }
  });

  test('GDD values use the Celsius-day convention and round-trip to Fahrenheit', () => {
    const corn = cropById('corn');
    expect(corn.gdd).toMatchObject({
      base_c: 10,
      upper_c: 30,
      to_maturity_c_days: 1425,
    });
    expect(celsiusDaysToFahrenheitDays(1425)).toBeCloseTo(2565, 10);
    expect(fahrenheitDaysToCelsiusDays(2565)).toBeCloseTo(1425, 10);
    for (const crop of bundle.crops.crops) {
      expect(crop.gdd.to_maturity_c_days).toBeGreaterThan(0);
      expect(crop.gdd.upper_c).toBeGreaterThan(crop.gdd.base_c);
    }
  });

  test('seed population is available for count-based crops and evaluates at planting', () => {
    const countBased = bundle.crops.crops.filter((crop) =>
      crop.planting.seed_rates.some((rate) => rate.unit === 'seeds/ac'),
    );
    expect(countBased.length).toBeGreaterThanOrEqual(8);
    for (const crop of countBased) {
      const rate = crop.planting.seed_rates.find(
        (entry) => entry.unit === 'seeds/ac',
      );
      const stand = crop.planting.typical_final_stand_fraction;
      if (rate === undefined || stand === null) continue;
      const population = rate.quantity * stand;
      expect(population).toBeGreaterThan(10_000);
      expect(population).toBeLessThan(2_000_000);
    }
  });
});

// @lat: [[unit-catalog#Catalog unit tests#catalog margin and break-even indicators]]
describe('catalog margin and break-even indicators', () => {
  test('computes corn seed, nitrogen, margin, break-even and seed share', () => {
    const corn = cropById('corn');
    const indicators = cropEconomicIndicators(
      corn,
      bundle.products,
      bundle.equipment,
    );
    expect(indicators.seedCostCentsPerAcre).toBe(10_120);
    expect(indicators.nitrogenCostCentsPerAcre).toBe(8_140);
    expect(indicators.variableCostCentsPerAcre).toBe(18_260);
    expect(indicators.grossRevenueCentsPerAcre).toBe(101_200);
    expect(indicators.grossMarginCentsPerAcre).toBe(82_940);
    expect(indicators.breakEvenYield?.unit).toBe('bu');
    expect(indicators.breakEvenYield?.quantity).toBeCloseTo(18_260 / 460, 10);
    expect(indicators.seedCostShare).toBeCloseTo(0.1, 10);
    expect(indicators.machineHoursPerHa).toBeGreaterThan(0);
  });

  test('every crop has a report row and every revenue crop has a break-even yield', () => {
    for (const crop of bundle.crops.crops) {
      const indicators = cropEconomicIndicators(
        crop,
        bundle.products,
        bundle.equipment,
      );
      expect(indicators.cropId).toBe(crop.id);
      expect(indicators.seedCostCentsPerAcre).not.toBeNull();
      if (indicators.grossRevenueCentsPerAcre === null) {
        expect(crop.id).toBe('cover_mix');
        expect(indicators.grossMarginCentsPerAcre).toBeNull();
        expect(indicators.breakEvenYield).toBeNull();
        continue;
      }
      expect(indicators.grossMarginCentsPerAcre).not.toBeNull();
      expect(indicators.grossMarginCentsPerAcre ?? 0).toBeGreaterThanOrEqual(0);
      expect(indicators.breakEvenYield).not.toBeNull();
      expect(indicators.seedCostShare).toBeGreaterThan(0);
    }
  });

  test('floor-priced seed SKUs no longer produce negative provisional margins', () => {
    const negative = bundle.crops.crops.filter((crop) => {
      const indicators = cropEconomicIndicators(
        crop,
        bundle.products,
        bundle.equipment,
      );
      return (
        indicators.grossMarginCentsPerAcre !== null &&
        indicators.grossMarginCentsPerAcre < 0
      );
    });
    expect(negative.map((crop) => crop.id)).toEqual([]);
  });

  test('representative machine hours fall with wider/faster machines', () => {
    const planter = representativeMachineHoursPerHa(
      'corn',
      bundle.equipment,
      'plant',
    );
    expect(planter).not.toBeNull();
    expect(planter ?? 0).toBeGreaterThan(0);
    expect(planter ?? 0).toBeLessThan(1);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CROP_IDS).not.toBeAny();
expectTypeOf(celsiusDaysToFahrenheitDays).not.toBeAny();
expectTypeOf(cropEconomicIndicators).not.toBeAny();
expectTypeOf(fahrenheitDaysToCelsiusDays).not.toBeAny();
expectTypeOf(grossRevenueCentsPerAcre).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(loadCropCatalog).not.toBeAny();
expectTypeOf(provenanceGaps).not.toBeAny();
expectTypeOf(representativeMachineHoursPerHa).not.toBeAny();
expectTypeOf(seedCostCentsPerAcre).not.toBeAny();
