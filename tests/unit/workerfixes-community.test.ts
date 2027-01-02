/** Deduped community/counterparty acceptance regressions (NF, FB, CF, OB-CR). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  COMPLAINT_MAGNITUDE_MAX,
  complaintStandingDelta,
} from '../../src/farmbench/engine/community.ts';
import { patronageNight } from '../../src/farmbench/engine/finance/transfers-night.ts';
import { recordCommunityReputation } from '../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { FOOD_BANK_DAILY_INTAKE_CAP_UNITS } from '../../src/farmbench/engine/state/community-state.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { COMMUNITY_EQUIPMENT_SHARE_FEE_CEILING_CENTS } from '../../src/farmbench/tools/registry/community.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit#Unit test suite#workerfixes-community]]
const catalog = await loadCatalogBundle();
const FOOD_BANK = 'neighbour-foodbank';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: 'workerfixes-community' });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** A sound, unsellable-grade, traceable crop lot with zero carried value. */
function withSoundLot(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      {
        id: 'L-WF-SOUND',
        productId: 'corn',
        quantity: 10,
        unit: 'bu',
        valueCents: 0,
        grade: 'Sample',
        origin: { herdId: 'H-WF-TRACE', day: 1, yearIndex: 0 },
      },
    ],
  };
}

describe('deduped equipment share (NF-01 / NF-04)', () => {
  test('a caller fee cannot mint cash and a machine loan is persisted and closed', () => {
    const state = starter();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no owned machine');
    const lent = invoke('share_equipment', state, {
      neighbourId: 'neighbour-hansen',
      machineId: machine.machineId,
      direction: 'lend',
      feeCents: 999_999_999,
    });
    expect(lent.code).toBe('OK');
    expect(dataOf(lent)['ignoredArgs']).toMatchObject({
      feeCents: 999_999_999,
    });
    expect(Number(dataOf(lent)['cashDeltaCents'])).toBeLessThanOrEqual(
      COMMUNITY_EQUIPMENT_SHARE_FEE_CEILING_CENTS,
    );
    const loanId = String(dataOf(lent)['loanId']);
    expect(
      lent.state.extendedSystems?.communityEquipmentLoans?.[0]?.status,
    ).toBe('on_loan');

    const duplicate = invoke('share_equipment', lent.state, {
      neighbourId: 'neighbour-hansen',
      machineId: machine.machineId,
      direction: 'lend',
    });
    expect(duplicate.code).toBe('MACHINE_ON_LOAN');

    const returned = invoke('return_equipment', lent.state, { loanId });
    expect(returned.code).toBe('OK');
    expect(
      returned.state.extendedSystems?.communityEquipmentLoans?.[0]?.status,
    ).toBe('returned');
  });
});

describe('deduped intake and replay guards (NF-02, FB-01, FB-04, FB-05)', () => {
  test('fractional quantities are rejected before any write', () => {
    const product = catalog.products.products.find(
      (candidate) => candidate.base_price.unit === 'bu',
    );
    if (product === undefined) throw new Error('no bushel product');
    const donate = invoke('donate', starter(), {
      neighbourId: FOOD_BANK,
      product: 'corn',
      quantity: 2.5,
      actingAs: 'W-owner',
    });
    expect(donate.code).toBe('VALIDATION_ERROR');
    const buy = invoke('trade_with_neighbour', starter(), {
      action: 'buy',
      // Trade counterparties are farms and beekeepers; a food bank is a
      // donation outlet only (TRADE_COUNTERPARTY_KINDS).
      neighbourId: 'neighbour-hansen',
      product: product.id,
      quantity: 2.5,
    });
    expect(buy.code).toBe('VALIDATION_ERROR');
  });

  test('an over-cap donation names the next window and leaves state untouched', () => {
    const product = catalog.products.products.find(
      (candidate) => candidate.base_price.unit === 'bu',
    );
    if (product === undefined) throw new Error('no bushel product');
    const start = withSoundLot(starter());
    const state = {
      ...start,
      extendedSystems: {
        ...start.extendedSystems,
        foodBank: {
          dailyCapUnits: FOOD_BANK_DAILY_INTAKE_CAP_UNITS,
          remainingUnits: 1,
          resetYearIndex: start.clock.yearIndex,
          resetDay: start.clock.day,
          donationStandingPoints: {},
          donations: [],
        },
      },
    };
    const result = invoke('donate', state, {
      neighbourId: FOOD_BANK,
      product: 'corn',
      quantity: 2,
      actingAs: 'W-owner',
    });
    expect(result.code).toBe('INTAKE_CAPACITY_EXCEEDED');
    expect(dataOf(result)['enablingTool']).toBe('advance_one_day');
    expect(result.state).toBe(state);
  });

  test('replaying the engine-derived transfer id is refused', () => {
    const product = catalog.products.products.find(
      (candidate) => candidate.base_price.unit === 'bu',
    );
    if (product === undefined) throw new Error('no bushel product');
    const state = withSoundLot(starter());
    const first = invoke('donate', state, {
      neighbourId: FOOD_BANK,
      product: 'corn',
      quantity: 1,
      actingAs: 'W-owner',
    });
    expect(first.code).toBe('OK');
    const transferId = String(dataOf(first)['transferId']);
    const replay = invoke('donate', first.state, {
      neighbourId: FOOD_BANK,
      product: 'corn',
      quantity: 2,
      transferId,
      actingAs: 'W-owner',
    });
    expect(replay.code).toBe('DUPLICATE_DONATION');
    expect(replay.state).toBe(first.state);
  });
});

describe('deduped neighbour standing authority (CF-01 / NF-09)', () => {
  test('community reputation writes one bounded neighbour key', () => {
    const state = starter();
    const next = recordCommunityReputation(
      state,
      'neighbour-creek',
      5,
      'probe',
    );
    expect(
      next.reputation?.counterparties?.['neighbour:neighbour-creek']?.score,
    ).toBe(55);
    expect(
      next.reputation?.counterparties?.['neighbour:neighbour-orchard'],
    ).toEqual(
      state.reputation?.counterparties?.['neighbour:neighbour-orchard'],
    );
    for (let index = 0; index < 20; index += 1) {
      const clamped = recordCommunityReputation(
        next,
        'neighbour-creek',
        5,
        'probe',
      );
      expect(
        clamped.reputation?.counterparties?.['neighbour:neighbour-creek']
          ?.score,
      ).toBeLessThanOrEqual(100);
    }
  });

  test('complaint magnitude is bounded by the published maximum', () => {
    const neighbour = starter().neighbours?.find(
      (entry) => entry.id === 'neighbour-hansen',
    );
    if (neighbour === undefined) throw new Error('missing Hansen neighbour');
    const bounded = complaintStandingDelta('trespass', COMPLAINT_MAGNITUDE_MAX);
    const unbounded = complaintStandingDelta('trespass', 1000);
    expect(Math.abs(bounded)).toBe(Math.abs(unbounded));
  });
});

describe('deduped co-op patronage single credit (OB-CR-01 / OB-CR-12)', () => {
  test('a delivered bushel is patronized once per year', () => {
    const base = starter();
    const seeded = {
      ...base,
      clock: { ...base.clock, day: 365, phase: 'evening' as const },
      extendedSystems: {
        ...base.extendedSystems,
        coop: {
          equityCents: 0,
          cashPatronageCents: 0,
          deliveredBushels: 1000,
          patronizedBushels: 0,
        },
      },
    };
    const context = {
      clock: seeded.clock,
      seed: 'workerfixes-patronage',
      inspectionProbability: 0,
    };
    const settled = patronageNight(seeded, context);
    const after = settled.extendedSystems?.coop;
    expect(after?.patronizedBushels).toBe(1000);
    expect(after?.lastPatronageYearIndex).toBe(seeded.clock.yearIndex);
    const replay = patronageNight(settled, context);
    expect(replay).toBe(settled);
  });
});
