/** Final-pass acceptance regressions for the still-unaddressed worker findings. */
import { describe, expect, test } from 'bun:test';
// Imported before the registry graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { absoluteRunDay } from '../../src/farmbench/core/calendar.ts';
import {
  getBuyerStanding,
  REGULATOR_COMPLIANCE_WEIGHT,
  regulatorComplianceFactor,
} from '../../src/farmbench/engine/buyer-standing.ts';
import { sweepComplianceFilings } from '../../src/farmbench/engine/compliance.ts';
import {
  cancelInputOrder,
  placeInputOrder,
} from '../../src/farmbench/engine/input-market.ts';
import type { WorkerState } from '../../src/farmbench/engine/labor.ts';
import {
  createLaborSystem,
  dailyLaborCycle,
} from '../../src/farmbench/engine/labor-system.ts';
import { NAMED_LANDLORD_ID } from '../../src/farmbench/engine/lease-shared.ts';
import { counterpartyKind } from '../../src/farmbench/engine/negotiation.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  defaultCounterpartyReputation,
  getReputationScore,
  landlordReputationKey,
} from '../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { environmentalQualityBreakdown } from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#final-workers-workers]]
const catalog = await loadCatalogBundle();

async function base(): Promise<FarmState> {
  return buildStartingState(catalog);
}

function withReputationScore(
  state: FarmState,
  counterpartyId: string,
  score: number,
): FarmState {
  return {
    ...state,
    reputation: {
      counterparties: {
        ...state.reputation?.counterparties,
        [counterpartyId]: { ...defaultCounterpartyReputation(), score },
      },
    },
  };
}

describe('final-workers: input supplier standing is live on both sides', () => {
  test('availability and unit price derive from the persisted supplier score', async () => {
    const state = await base();
    const product = catalog.products.products.find(
      (entry) => entry.id === 'fertilizer-n',
    );
    const supplier = catalog.products.supplier_policies.find(
      (entry) => entry.id === product?.supplier_id,
    );
    if (product === undefined || supplier === undefined) {
      throw new TypeError('missing fertilizer product/supplier in catalog');
    }
    const weak = placeInputOrder(
      withReputationScore(state, COUNTERPARTY.inputSupplier, 0),
      product,
      supplier,
      1000,
    );
    const strong = placeInputOrder(
      withReputationScore(state, COUNTERPARTY.inputSupplier, 100),
      product,
      supplier,
      1000,
    );
    expect(weak.code).toBe('PARTIAL_FILL');
    expect(strong.code).toBe('OK');
    expect(weak.data).toMatchObject({ fulfilledQuantity: 800 });
    expect(strong.data).toMatchObject({ fulfilledQuantity: 1000 });
    expect(
      Number((weak.data as Record<string, unknown>)['unitPriceCents']),
    ).toBeGreaterThan(
      Number((strong.data as Record<string, unknown>)['unitPriceCents']),
    );
  });

  test('one settled order credits and one cancellation docks exactly once', async () => {
    const state = await base();
    const product = catalog.products.products.find(
      (entry) => entry.id === 'layer-ration',
    );
    const supplier = catalog.products.supplier_policies.find(
      (entry) => entry.id === product?.supplier_id,
    );
    if (product === undefined || supplier === undefined) {
      throw new TypeError('missing feed product/supplier in catalog');
    }
    const placed = placeInputOrder(state, product, supplier, 10);
    expect(['OK', 'PARTIAL_FILL']).toContain(placed.code);
    expect(getReputationScore(placed.state, COUNTERPARTY.inputSupplier)).toBe(
      51,
    );
    const orderId = String((placed.data as { id: string }).id);
    const cancelled = cancelInputOrder(placed.state, orderId);
    expect(cancelled.code).toBe('OK');
    expect(
      getReputationScore(cancelled.state, COUNTERPARTY.inputSupplier),
    ).toBe(50);
    const replay = cancelInputOrder(cancelled.state, orderId);
    expect(getReputationScore(replay.state, COUNTERPARTY.inputSupplier)).toBe(
      50,
    );
  });
});

describe('final-workers: the named lessor is bound and reaches NAV', () => {
  test('the opening lease, resolver, classifier and NAV agree', async () => {
    const state = await base();
    const lease = state.leases?.agreements[0];
    if (lease === undefined) throw new TypeError('missing opening lease');
    expect(lease.landlordId).toBe(NAMED_LANDLORD_ID);
    expect(landlordReputationKey(state)).toBe(NAMED_LANDLORD_ID);
    expect(landlordReputationKey(state, lease.leaseId)).toBe(NAMED_LANDLORD_ID);
    expect(counterpartyKind(NAMED_LANDLORD_ID)).toBe('landlord');
    expect(counterpartyKind('landlord')).toBe('landlord');
    expect(counterpartyKind('npc-farm')).toBe('npc_farm');
    expect(counterpartyKind('unknown-id')).toBe('unknown');
    // A beekeeper is its own counterparty class, not generic labour.
    expect(counterpartyKind(COUNTERPARTY.beekeeper)).toBe('beekeeper');
    expect(counterpartyKind(COUNTERPARTY.contractor)).toBe('labour');
    void validateToolArgs;

    const upgraded = withReputationScore(state, NAMED_LANDLORD_ID, 60);
    expect(environmentalQualityBreakdown(upgraded).landlordStandingCents).toBe(
      4_000,
    );
  });
});

describe('final-workers: regulator standing is consumed and single-hit', () => {
  test('a poor compliance record lowers priced buyer terms', async () => {
    const state = await base();
    expect(regulatorComplianceFactor(state)).toBe(1);
    const hit = adjustReputation(
      state,
      COUNTERPARTY.regulator,
      -12,
      'violation: probe',
    );
    expect(regulatorComplianceFactor(hit)).toBeLessThan(1);
    expect(
      getBuyerStanding(hit, COUNTERPARTY.elevator).priceMultiplier,
    ).toBeLessThan(
      getBuyerStanding(state, COUNTERPARTY.elevator).priceMultiplier,
    );
    expect(REGULATOR_COMPLIANCE_WEIGHT).toBeGreaterThan(0);
  });

  test('one late filing posts exactly one published regulator hit', async () => {
    const state = await base();
    const late: FarmState = {
      ...state,
      clock: { ...state.clock, day: 140 },
      programsState: {
        applications: [
          'filed:acreage_report:140',
          'filed:insurance_sales_closing:10',
        ],
        funds: {},
      },
    };
    const swept = sweepComplianceFilings(late, late.clock, false);
    const regulatorBefore = getReputationScore(state, COUNTERPARTY.regulator);
    expect(getReputationScore(swept, COUNTERPARTY.regulator)).toBe(
      regulatorBefore - 4,
    );
    expect(
      swept.reputation?.counterparties[COUNTERPARTY.regulator]?.lastReason,
    ).toMatch(/^violation: acreage_report/);
    const replay = sweepComplianceFilings(swept, swept.clock, false);
    expect(getReputationScore(replay, COUNTERPARTY.regulator)).toBe(
      regulatorBefore - 4,
    );
  });
});

describe('final-workers: processor standing prices the settlement', () => {
  test('better standing raises the paid processor payout', async () => {
    const state = await base();
    const tool = findTool('send_to_processing');
    if (tool === undefined) throw new TypeError('missing send_to_processing');
    const invoke = (s: FarmState) =>
      tool.invoke(
        s,
        { species: 'layer', headCount: 1 },
        { seed: 'final-workers', catalog },
      );
    const neutral = invoke(state);
    const trusted = invoke(
      adjustReputation(state, COUNTERPARTY.processor, 35, 'good dealing'),
    );
    expect(neutral.code).toBe('OK');
    expect(trusted.code).toBe('OK');
    const paid = (result: typeof neutral): number =>
      Number((result.data as { payoutCents: number }).payoutCents);
    expect(paid(trusted)).toBeGreaterThan(paid(neutral));
    expect(
      (trusted.data as { processorStandingPriceMultiplier: number })
        .processorStandingPriceMultiplier,
    ).toBeCloseTo(1.035, 6);
  });
});

describe('final-workers: the documented daily fatigue cycle is reproduced', () => {
  test('a 12-hour day adds fatigue and a capped overtime premium', () => {
    const worker: WorkerState = {
      id: 'W-FINAL',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2_000,
      shiftHours: 8,
      fatigue: 10,
      payAccruedCents: 0,
      employed: true,
    };
    const cycle = dailyLaborCycle(worker, 12);
    expect(cycle.cappedHours).toBe(12);
    expect(cycle.overtimeHours).toBe(4);
    expect(cycle.fatigue).toBe(30);
    expect(cycle.overtimePremiumCents).toBe(4_000);
    const over = dailyLaborCycle(worker, 20);
    expect(over.cappedHours).toBe(12);
    expect(over.excessHoursIgnored).toBe(8);
    expect(dailyLaborCycle(worker, 8).overtimePremiumCents).toBe(0);
  });

  test('the Night labor pass applies the daily cycle, not a backdated label', async () => {
    const state = await base();
    const worker: WorkerState = {
      id: 'W-FINAL',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2_000,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 24_000,
      employed: true,
    };
    const seeded: FarmState = {
      ...state,
      labour: { workers: [worker], wagesPayableCents: 0 },
      workerSeams: [
        {
          workerId: worker.id,
          hoursWorkedToday: 12,
          hoursWorkedTodayDay: absoluteRunDay(
            state.clock.yearIndex,
            state.clock.day,
          ),
        },
      ],
    };
    const night = createLaborSystem().run(seeded, {
      completedClock: { ...state.clock, phase: 'night' },
      seed: 'final-workers-fatigue',
    });
    const settled = night.labour?.workers.find(
      (entry) => entry.id === worker.id,
    );
    expect(settled?.fatigue).toBe(20);
    expect(settled?.lastSettledPayCents).toBe(28_000);
  });
});
