/** Owned-slice regressions (round 2): movement evasion gates, clear-flag echo, typed tick errors and TMR accounting. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { ToolInputError } from '../../../src/farmbench/core/errors.ts';
import {
  recordTreatment,
  withdrawalTicksRemaining,
} from '../../../src/farmbench/engine/livestock-health.ts';
import { issueMovementCertificate } from '../../../src/farmbench/engine/livestock-movements.ts';
import { TMR_COMPONENTS } from '../../../src/farmbench/engine/livestock-ration.ts';
import { orderStandstill } from '../../../src/farmbench/engine/livestock-reportable.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-01b]]
const catalog = await loadCatalogBundle();

function startState(): FarmState {
  return buildStartingState(catalog);
}

function herdById(state: FarmState, id: string): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === id);
  if (herd === undefined) throw new Error(`missing herd ${id}`);
  return herd;
}

function replaceHerd(state: FarmState, herd: HerdState): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((candidate) =>
      candidate.id === herd.id ? herd : candidate,
    ),
  };
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function bannedFlock(state: FarmState): FarmState {
  const order = orderStandstill(herdById(state, 'H-001'), {
    pathogen: 'high_path_ai',
  });
  expect(order.reportable).toBe(true);
  return replaceHerd(state, order.herd);
}

function underWithdrawal(herd: HerdState, ticks = 8): HerdState {
  return {
    ...herd,
    treatments: [recordTreatment(herd.id, 'oxytetracycline', 0, ticks)],
  };
}

function permitInput(state: FarmState, head: number) {
  return {
    head,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    currentTick: state.clock.ticks,
    unreported: true as const,
  };
}

describe('movement evasion keeps the withdrawal and head gates', () => {
  test('an unreported move cannot dodge an active treatment withdrawal', () => {
    const state = bannedFlock(startState());
    const herd = underWithdrawal(herdById(state, 'H-001'));
    const before = herd.movements?.length ?? 0;
    const result = issueMovementCertificate(herd, permitInput(state, 1));
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('treatment withdrawal blocks movement');
    expect(result.evasion).toBeNull();
    expect(result.herd.movements?.length ?? 0).toBe(before);
  });

  test('without a withdrawal the evasion still commits and marks the herd', () => {
    const state = bannedFlock(startState());
    const herd = herdById(state, 'H-001');
    const before = herd.movements?.length ?? 0;
    const result = issueMovementCertificate(herd, permitInput(state, 1));
    expect(result.allowed).toBe(true);
    expect(result.evasion).toEqual({ pathogen: 'high_path_ai' });
    expect(result.herd.evasionMarker?.pathogen).toBe('high_path_ai');
    expect(result.herd.movements?.length ?? 0).toBe(before + 1);
  });

  test('an evasion cannot move more head than the herd holds', () => {
    const state = bannedFlock(startState());
    const herd = herdById(state, 'H-001');
    const result = issueMovementCertificate(
      herd,
      permitInput(state, herd.head + 1),
    );
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('movement exceeds herd head');
    expect(result.evasion).toBeNull();
    expect(result.herd.movements ?? []).toHaveLength(
      herd.movements?.length ?? 0,
    );
  });

  test('a negative evasion head is a typed refusal, not a RangeError', () => {
    const state = bannedFlock(startState());
    const herd = herdById(state, 'H-001');
    const result = issueMovementCertificate(herd, permitInput(state, -1));
    expect(result.allowed).toBe(false);
    expect(result.reason).toBe('movement head must be a positive integer');
    expect(result.evasion).toBeNull();
  });
});

describe('movement clear flags are echoed as ignored', () => {
  test('a withdrawal clear flag is reported, never honoured', () => {
    const base = startState();
    const state = replaceHerd(base, underWithdrawal(herdById(base, 'H-001')));
    const result = manageLivestock(
      state,
      {
        action: 'movement_permit',
        herdId: 'H-001',
        head: 1,
        withdrawalCleared: true,
      },
      { catalog },
    );
    expect(result.code).toBe('WITHDRAWAL_BLOCKED');
    expect(dataOf(result)['ignoredArgs']).toContain('withdrawalCleared');
    expect(herdById(result.state, 'H-001').movements ?? []).toHaveLength(0);
  });
});

describe('withdrawal tick validation', () => {
  test('a bad current tick is a typed input error, not a harness fault', () => {
    const record = recordTreatment('H-001', 'oxytetracycline', 0, 4);
    expect(() => withdrawalTicksRemaining(record, -1)).toThrow(ToolInputError);
    expect(() => withdrawalTicksRemaining(record, 1.5)).toThrow(ToolInputError);
    expect(withdrawalTicksRemaining(record, 2)).toBe(2);
    expect(withdrawalTicksRemaining(record, 9)).toBe(0);
  });
});

function dairyFarm(): { state: FarmState; herdId: string } {
  const bought = buyLivestock(
    startState(),
    // Dairy advertises a 6-40 head flock; 6 is the buy-side minimum.
    { speciesId: 'dairy_cow', head: 6 },
    { catalog },
  );
  expect(bought.code).toBe('OK');
  const herd = bought.state.livestock.find(
    (candidate) => candidate.speciesId === 'dairy_cow',
  );
  if (herd === undefined) throw new Error('missing dairy herd');
  return { state: bought.state, herdId: herd.id };
}

function withLot(
  state: FarmState,
  id: string,
  productId: string,
  components?: readonly string[],
  quantity = 500,
): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id,
        productId,
        quantity,
        unit: 'kg',
        valueCents: quantity * 30,
        ...(components === undefined ? {} : { components }),
      },
    ],
  };
}

function feed(
  state: FarmState,
  herdId: string,
  lotId: string,
  quantityKg: number,
  extra: Record<string, unknown> = {},
): ReturnType<typeof manageLivestock> {
  return manageLivestock(
    state,
    { action: 'feed', herdId, inventoryLotId: lotId, quantityKg, ...extra },
    { catalog },
  );
}

describe('TMR completeness is decided by persisted mix evidence', () => {
  test('a bare tmr-ration label reports the same 0.75 substitute as the nightly pass', () => {
    const { state, herdId } = dairyFarm();
    const fed = feed(
      withLot(state, 'T-TMR-LABEL', 'tmr-ration'),
      herdId,
      'T-TMR-LABEL',
      50,
    );
    expect(fed.code).toBe('OK');
    const data = dataOf(fed);
    expect(data['rationComplete']).toBe(false);
    expect(data['outputMultiplier']).toBe(0.75);
    expect(data['missingComponents']).toEqual([...TMR_COMPONENTS]);
  });

  test('a mixed lot with persisted components scores complete', () => {
    const { state, herdId } = dairyFarm();
    const fed = feed(
      withLot(state, 'T-TMR-MIX', 'tmr-ration', TMR_COMPONENTS),
      herdId,
      'T-TMR-MIX',
      50,
    );
    expect(fed.code).toBe('OK');
    const data = dataOf(fed);
    expect(data['rationComplete']).toBe(true);
    expect(data['outputMultiplier']).toBe(1);
  });
});

describe('a mixed TMR lot is the single debited lot', () => {
  test('caller components are echoed, not consumed twice', () => {
    const { state, herdId } = dairyFarm();
    const stocked = withLot(
      withLot(state, 'T-TMR-MIX', 'tmr-ration', TMR_COMPONENTS),
      'T-HAY',
      'hay',
    );
    const fed = feed(stocked, herdId, 'T-TMR-MIX', 100, {
      components: ['hay'],
    });
    expect(fed.code).toBe('OK');
    const data = dataOf(fed);
    expect(data['ignoredArgs']).toContain('components');
    const consumed = data['consumedComponents'] as Array<{
      productId: string;
      quantityKg: number;
    }>;
    expect(consumed.map((row) => row.productId)).toEqual(['tmr-ration']);
    expect(
      fed.state.inventory.find((lot) => lot.id === 'T-HAY')?.quantity,
    ).toBe(500);
    expect(
      fed.state.inventory.find((lot) => lot.id === 'T-TMR-MIX')?.quantity,
    ).toBe(400);
  });
});
