/** W2 processing/welfare regressions: settlement seam, capacity, floor, unmanaged herds. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  HOUSING_GUIDE_MATRIX,
  HOUSING_KINDS,
  housingFacilityDefaults,
} from '../../src/farmbench/engine/housing.ts';
import {
  auctionSale,
  cullSettlementCents,
  DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD,
  DELIVERY_WELFARE_FLOOR,
  PROCESSOR_CAPACITY_OVERFLOW,
  processorCapacityGate,
  processorDailyCapacity,
  processorDeliveryAcceptance,
  processorDeliverySlots,
  processorTransportSettlement,
  WELFARE_MINIMUM_STANDARD,
} from '../../src/farmbench/engine/livestock-processing.ts';
import {
  herdWelfare,
  transportWelfare,
  welfarePremiumMultiplier,
} from '../../src/farmbench/engine/livestock-welfare.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#w2-processing]]
/** Valid baseline state for welfare scoring. */
async function baseState(): Promise<FarmState> {
  const run = await createRun({ seed: 'w2-processing' });
  return run.state;
}

/** Herd with no husbandry ledger, so only housing defaults can score it. */
function unmanagedHerd(): HerdState {
  return {
    id: 'W2-UNMANAGED',
    speciesId: 'swine',
    head: 10,
    valueCents: 1_000_000,
    feedReserveKg: 500,
    feedReserveValueCents: 10_000,
    waterReserveL: 500,
    healthPct: 90,
    productUnits: 0,
    manureKg: 0,
    housing: 'confined',
    housingId: 'W2-PEN',
  };
}

/** State with one unmanaged herd in a penned facility. */
async function unmanagedState(): Promise<FarmState> {
  const base = await baseState();
  return {
    ...base,
    housings: [
      { id: 'W2-PEN', kind: 'pen', capacityHead: 100, condition: 100 },
    ],
    livestock: [unmanagedHerd()],
  };
}

describe('DCR-08: shared cull settlement seam', () => {
  test('auction sale publishes the same fee and spread as the seam', () => {
    const economics = {
      grossCents: 1_000_000,
      head: 10,
      commissionBps: 200,
      yardageCentsPerHead: 150,
      shrinkPct: 2,
      payoutMultiplier: 0.98,
    };
    const result = auctionSale({
      head: economics.head,
      bids: [{ bidderId: 'buyer-a', priceCentsPerHead: 100_000 }],
      reserveCentsPerHead: 50_000,
      commissionBps: economics.commissionBps,
      yardageCentsPerHead: economics.yardageCentsPerHead,
      shrinkPct: economics.shrinkPct,
      transportPayoutMultiplier: economics.payoutMultiplier,
    });
    const expected = cullSettlementCents(economics);
    expect(result.sold).toBe(true);
    expect(result.settlement).toEqual(expected);
    expect(result.feeCents).toBe(expected.feeCents);
    expect(result.spreadCents).toBe(expected.spreadCents);
    expect(result.feeCents).toBe(
      result.commissionCents + expected.yardageCents,
    );
    expect(result.spreadCents).toBe(result.shrinkCents);
    expect(result.netCents).toBe(expected.netCents);
  });

  test('two outlets using the seam report identical fee and spread', () => {
    const economics = {
      grossCents: 500_000,
      head: 5,
      commissionBps: 175,
      yardageCentsPerHead: 200,
      shrinkPct: 1,
      payoutMultiplier: 1,
    };
    const ring = auctionSale({
      head: economics.head,
      bids: [{ bidderId: 'buyer-b', priceCentsPerHead: 100_000 }],
      reserveCentsPerHead: 50_000,
      commissionBps: economics.commissionBps,
      yardageCentsPerHead: economics.yardageCentsPerHead,
      shrinkPct: economics.shrinkPct,
    }).settlement;
    const pen = cullSettlementCents(economics);
    expect(ring).toEqual(pen);
    expect(ring?.feeCents).toBe(pen.feeCents);
    expect(ring?.spreadCents).toBe(pen.spreadCents);
  });
});

describe('DCR-09: state-derived processor capacity and published overflow', () => {
  test('capacity scales to herd scale instead of the fixed default', () => {
    const capacity = processorDailyCapacity({ herdHeads: [10, 10] });
    expect(capacity.basis).toBe('herd-scale');
    expect(capacity.totalHerdHead).toBe(20);
    expect(capacity.largestHerdHead).toBe(10);
    expect(capacity.dailyCapacityHead).toBe(12);
    expect(capacity.dailyCapacityHead).toBeGreaterThanOrEqual(10);
    expect(capacity.dailyCapacityHead).toBeLessThan(
      DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD,
    );
  });

  test('a second herd overflows instead of being silently accepted', () => {
    const capacity = processorDailyCapacity({ herdHeads: [10, 10] });
    const first = processorCapacityGate({
      requestedHead: 10,
      dailyCapacityHead: capacity.dailyCapacityHead,
    });
    expect(first.code).toBe('OK');
    expect(first.overflow).toBe(false);
    expect(first.remainingHead).toBe(capacity.dailyCapacityHead);
    const second = processorCapacityGate({
      requestedHead: 10,
      dailyCapacityHead: capacity.dailyCapacityHead,
      usedToday: first.acceptedHead,
    });
    expect(second.code).toBe(PROCESSOR_CAPACITY_OVERFLOW);
    expect(second.overflow).toBe(true);
    expect(second.remainingHead).toBe(2);
    expect(second.acceptedHead).toBe(2);
    expect(second.deferredHead).toBe(8);
  });

  test('slot planning publishes deferred head and an overflow code', () => {
    const capacity = processorDailyCapacity({ herdHeads: [10, 10] });
    const plan = processorDeliverySlots({
      entries: [
        {
          id: 'HERD-A',
          speciesId: 'swine',
          head: 10,
          readyDay: 1,
          welfareScore: 80,
        },
        {
          id: 'HERD-B',
          speciesId: 'swine',
          head: 10,
          readyDay: 1,
          welfareScore: 80,
        },
      ],
      day: 1,
      dailyCapacityHead: capacity.dailyCapacityHead,
      horizonDays: 1,
    });
    expect(plan.accepted).toHaveLength(1);
    expect(plan.queued).toHaveLength(1);
    expect(plan.overflow).toBe(true);
    expect(plan.deferredHead).toBe(10);
    expect(plan.overflowCode).toBe(PROCESSOR_CAPACITY_OVERFLOW);
  });
});

describe('WP-03/WP-04: canonical welfare floor and transport parity', () => {
  test('the processor floor is the canonical welfare minimum', () => {
    expect(DELIVERY_WELFARE_FLOOR).toBe(WELFARE_MINIMUM_STANDARD);
  });

  test('delivery acceptance rejects a sub-floor welfare score', () => {
    const below = processorDeliveryAcceptance({
      head: 5,
      avgWeightKg: 100,
      minWeightKg: 50,
      maxWeightKg: 200,
      welfareScore: DELIVERY_WELFARE_FLOOR - 1,
    });
    expect(below.accepted).toBe(false);
    expect(below.reasons).toContain('welfare below processor floor');
    const atFloor = processorDeliveryAcceptance({
      head: 5,
      avgWeightKg: 100,
      minWeightKg: 50,
      maxWeightKg: 200,
      welfareScore: DELIVERY_WELFARE_FLOOR,
    });
    expect(atFloor.accepted).toBe(true);
  });

  test('transport parity uses the canonical model and rejects sub-floor loads', () => {
    const good = processorTransportSettlement({
      condition: 'careful',
      hours: 2,
      head: 10,
      welfareScore: 80,
    });
    expect(good.code).toBe('OK');
    expect(good.meetsWelfareFloor).toBe(true);
    expect(good.transport).toEqual(
      transportWelfare({
        condition: 'careful',
        hours: 2,
        head: 10,
        welfareScore: 80,
      }),
    );
    expect(good.payoutMultiplier).toBe(
      Math.round(
        welfarePremiumMultiplier(80) * good.transport.payoutMultiplier * 1000,
      ) / 1000,
    );

    const badJourney = processorTransportSettlement({
      condition: 'poor',
      hours: 30,
      head: 10,
      welfareScore: 80,
    });
    expect(badJourney.meetsWelfareFloor).toBe(false);
    expect(badJourney.code).toBe('DELIVERY_WELFARE_BELOW_FLOOR');
    expect(badJourney.payoutMultiplier).toBe(0);
    expect(badJourney.effectiveHead).toBe(0);

    const badWelfare = processorTransportSettlement({
      condition: 'careful',
      hours: 1,
      head: 5,
      welfareScore: DELIVERY_WELFARE_FLOOR - 1,
    });
    expect(badWelfare.code).toBe('DELIVERY_WELFARE_BELOW_FLOOR');
  });
});

describe('SP-9: facility defaults and unmanaged herd welfare scoring', () => {
  test('every housing kind publishes bunk, trough and creep defaults', () => {
    for (const kind of HOUSING_KINDS) {
      const row = HOUSING_GUIDE_MATRIX[kind];
      expect(row.defaultBunkCmPerHead).toBeGreaterThan(0);
      expect(row.defaultTroughSpacesPerHead).toBeGreaterThan(0);
      expect(typeof row.defaultCreepZoneWarmed).toBe('boolean');
      expect(housingFacilityDefaults(kind)).toEqual({
        bunkCmPerHead: row.defaultBunkCmPerHead,
        troughSpacesPerHead: row.defaultTroughSpacesPerHead,
        creepZoneWarmed: row.defaultCreepZoneWarmed,
      });
    }
  });

  test('an unmanaged herd still receives full welfare scoring', async () => {
    const state = await unmanagedState();
    const report = herdWelfare(state, state.livestock[0] as HerdState);
    expect(report.facilityScore).toBe(10);
    expect(report.score).toBeGreaterThan(0);
    expect(report.band).toBeDefined();
    expect(report.meetsMinimumStandard).toBe(true);
    expect(report.issues).toContain('confined');
  });

  test('recorded poor facilities reduce the facility score', async () => {
    const state = await unmanagedState();
    const herd = state.livestock[0] as HerdState;
    const poor = herdWelfare(state, {
      ...herd,
      feedLot: { bunkCmPerHead: 1 },
      waterQuality: { qualityScore: 1, frozenFraction: 0, troughSpaces: 0 },
    });
    expect(poor.facilityScore).toBeLessThan(10);
    expect(poor.issues).toContain('crowded bunk');
    expect(poor.issues).toContain('too few trough spaces');
  });
});
