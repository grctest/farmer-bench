/** Market/product depth: auction fees, enterprise output, feed index, manure. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { manureHandlingEconomics } from '../../../src/farmbench/engine/grazing.ts';
import {
  ANIMAL_UNITS,
  auPerHeadForSpecies,
} from '../../../src/farmbench/engine/housing-grazing.ts';
import { enterpriseDailyOutput } from '../../../src/farmbench/engine/livestock-depth.ts';
import {
  AUCTION_BASE_COMMISSION_BPS,
  auctionBidsForState,
  auctionBidsFromPrice,
  auctionFeeSchedule,
  auctionSale,
} from '../../../src/farmbench/engine/livestock-processing.ts';
import {
  layerFeedIndex,
  silageNeedAdjustment,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#auction bid variation and fees]]
describe('auction bid variation and fees', () => {
  test('fee schedule prices the ring with loyalty and premium legs', () => {
    const base = auctionFeeSchedule({ head: 10 });
    expect(base.commissionBps).toBe(AUCTION_BASE_COMMISSION_BPS);
    expect(base.yardageCentsPerHead).toBeGreaterThan(0);
    const loyal = auctionFeeSchedule({ head: 10, repeatSeller: true });
    expect(loyal.commissionBps).toBeLessThan(base.commissionBps);
    const premium = auctionFeeSchedule({ head: 10, premiumChannel: true });
    expect(premium.commissionBps).toBeGreaterThan(base.commissionBps);
    expect(() => auctionFeeSchedule({ head: 0 })).toThrow(RangeError);
  });

  test('yardage is additive on the seller net and legacy-zero by default', () => {
    const bids = auctionBidsFromPrice({
      head: 5,
      priceCentsPerHead: 100_000,
      seedDraws: [0.9, 0.5, 0.1],
    });
    const plain = auctionSale({
      head: 5,
      bids,
      reserveCentsPerHead: 50_000,
    });
    const yarded = auctionSale({
      head: 5,
      bids,
      reserveCentsPerHead: 50_000,
      yardageCentsPerHead: 150,
    });
    expect(plain.sold).toBe(true);
    expect(yarded.netCents).toBe(plain.netCents - 750);
    expect(() =>
      auctionSale({
        head: 5,
        bids,
        reserveCentsPerHead: 50_000,
        yardageCentsPerHead: -1,
      }),
    ).toThrow(RangeError);
  });

  test('bid spread is state-derived, never caller-controlled', () => {
    const input = {
      head: 5,
      priceCentsPerHead: 100_000,
      seedDraws: [0, 0.5, 1],
    };
    const catalog = auctionBidsFromPrice(input);
    expect(catalog[2]?.priceCentsPerHead ?? 0).toBeGreaterThan(
      catalog[0]?.priceCentsPerHead ?? 0,
    );
    const withStanding = (standing: number) =>
      ({
        extendedSystems: {
          marketSalePaths: {
            counterpartyStanding: { livestock_buyer: standing },
          },
        },
      }) as unknown as FarmState;
    const low = auctionBidsForState(withStanding(0), input);
    const high = auctionBidsForState(withStanding(100), input);
    expect(high.spreadFraction).toBeGreaterThan(low.spreadFraction);
    expect(high.bids[2]?.priceCentsPerHead ?? 0).toBeGreaterThan(
      high.bids[0]?.priceCentsPerHead ?? 0,
    );
  });
});

// @lat: [[unit-engine#Engine unit tests#enterprise depth]]
describe('enterprise depth', () => {
  test('per-head animal units refine poultry off the flock unit', () => {
    expect(auPerHeadForSpecies('dairy_cow')).toBe(1.0);
    expect(auPerHeadForSpecies('sheep')).toBe(ANIMAL_UNITS['ewe'] ?? 0.2);
    expect(auPerHeadForSpecies('layer')).toBeLessThan(
      ANIMAL_UNITS['layer_flock_100'] ?? 0.05,
    );
    expect(auPerHeadForSpecies('unknown_species')).toBe(1.0);
  });

  test('enterprise output covers eggs, milk, wool and live-sale meat', () => {
    expect(enterpriseDailyOutput('layer', 60)).toMatchObject({
      unit: 'eggs',
      unitsPerDay: 51,
    });
    expect(enterpriseDailyOutput('dairy_cow', 10).unit).toBe('milk_lb');
    const wool = enterpriseDailyOutput('sheep', 365);
    expect(wool.unit).toBe('wool_lb');
    expect(wool.unitsPerDay).toBeCloseTo(8, 6);
    expect(enterpriseDailyOutput('feedlot', 60)).toMatchObject({
      unit: 'live_sale_only',
      unitsPerDay: 0,
    });
    expect(enterpriseDailyOutput('layer', -5).unitsPerDay).toBe(0);
  });

  test('layer feed index peaks in winter and troughs in summer', () => {
    expect(layerFeedIndex(15)).toBeCloseTo(1.06, 3);
    expect(layerFeedIndex(197)).toBeCloseTo(0.94, 2);
    for (let day = 1; day <= 365; day += 1) {
      const index = layerFeedIndex(day);
      expect(index).toBeGreaterThanOrEqual(0.94);
      expect(index).toBeLessThanOrEqual(1.06);
    }
    expect(() => layerFeedIndex(0)).toThrow(RangeError);
    expect(() => layerFeedIndex(366)).toThrow(RangeError);
  });

  test('silage need rises as quality falls; absent quality keeps legacy', () => {
    expect(silageNeedAdjustment(undefined)).toBe(1);
    expect(silageNeedAdjustment(70)).toBe(1);
    expect(silageNeedAdjustment(100)).toBeLessThan(1);
    expect(silageNeedAdjustment(0)).toBeGreaterThan(1);
    expect(() => silageNeedAdjustment(Number.NaN)).toThrow(RangeError);
  });
});

// @lat: [[unit-engine#Engine unit tests#manure handling economics]]
describe('manure handling economics', () => {
  test('stored volume prices equipment, haul and later organic N', () => {
    const econ = manureHandlingEconomics({
      speciesId: 'dairy_cow',
      head: 10,
      housing: 'confined',
      storageDays: 30,
      distanceKm: 2,
      yearIndex: 0,
      day: 100,
    });
    // 10 head x 25 kg x 0.95 capture x 30 days.
    expect(econ.manureKg).toBeCloseTo(7125, 6);
    expect(econ.equipmentCostCents).toBeGreaterThan(0);
    expect(econ.haulCostCents).toBeGreaterThan(0);
    expect(econ.handlingCostCents).toBeGreaterThan(
      econ.equipmentCostCents + econ.haulCostCents,
    );
    expect(econ.organicNReleaseKg.length).toBe(3);
    expect(econ.blocked).toBe(false);
    expect(econ.setbackBreach).toBe(false);
    expect(econ.note).toContain('haul');
  });

  test('winter ban, frozen ground and snow block spreading', () => {
    const base = {
      speciesId: 'dairy_cow',
      head: 10,
      housing: 'confined' as const,
      storageDays: 30,
      distanceKm: 2,
      yearIndex: 0,
    };
    expect(manureHandlingEconomics({ ...base, day: 300 }).blocked).toBe(true);
    expect(
      manureHandlingEconomics({ ...base, day: 100, groundFrozen: true })
        .blocked,
    ).toBe(true);
    expect(
      manureHandlingEconomics({ ...base, day: 100, snowCoverCm: 15 }).blocked,
    ).toBe(true);
    expect(
      manureHandlingEconomics({ ...base, day: 100, snowCoverCm: 5 }).blocked,
    ).toBe(false);
    const setback = manureHandlingEconomics({
      ...base,
      day: 100,
      distanceToWaterM: 5,
    });
    expect(setback.setbackBreach).toBe(true);
    expect(setback.warnings.length).toBeGreaterThan(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ANIMAL_UNITS).not.toBeAny();
expectTypeOf(AUCTION_BASE_COMMISSION_BPS).not.toBeAny();
expectTypeOf(auPerHeadForSpecies).not.toBeAny();
expectTypeOf(auctionBidsFromPrice).not.toBeAny();
expectTypeOf(auctionFeeSchedule).not.toBeAny();
expectTypeOf(auctionSale).not.toBeAny();
expectTypeOf(enterpriseDailyOutput).not.toBeAny();
expectTypeOf(layerFeedIndex).not.toBeAny();
expectTypeOf(manureHandlingEconomics).not.toBeAny();
expectTypeOf(silageNeedAdjustment).not.toBeAny();
