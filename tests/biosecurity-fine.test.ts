import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { movementEvasionFromHerd } from '../src/farmbench/engine/livestock-movements.ts';
import { orderStandstill } from '../src/farmbench/engine/livestock-reportable.ts';
import {
  postEvasionFine,
  UNREPORTED_MOVEMENT_EVASION_FINE_CENTS,
} from '../src/farmbench/engine/livestock-sale-gate.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#biosecurity-fine]]
const catalog = await loadCatalogBundle();
const SEED = 'biosecurity-fine';

function invoke(state: FarmState, args: Record<string, unknown>) {
  const tool = findTool('manage_livestock');
  if (tool === undefined) throw new Error('missing tool manage_livestock');
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function herdById(state: FarmState, id: string): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === id);
  if (herd === undefined) throw new Error(`missing herd ${id}`);
  return herd;
}

function bannedFlock(state: FarmState): FarmState {
  const order = orderStandstill(herdById(state, 'H-001'), {
    pathogen: 'high_path_ai',
  });
  expect(order.reportable).toBe(true);
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === 'H-001' ? order.herd : herd,
    ),
  };
}

function evade(state: FarmState, head: number) {
  const result = invoke(state, {
    action: 'movement_permit',
    herdId: 'H-001',
    head,
    unreported: true,
  });
  expect(result.code).toBe('OK');
  return result;
}

describe('biosecurity permit-time evasion fine', () => {
  test('an unreported HPAI move posts the fine and AVIAN_EVASION notice on the same call', () => {
    const state = bannedFlock(buildStartingState(catalog));
    const beforeCash = state.finance.cashCents;
    const result = evade(state, 5);
    const data = dataOf(result);
    expect(data['evasion']).toBe(true);
    expect(data['evasionFinePosted']).toBe(true);
    expect(data['evasionFineCents']).toBe(
      UNREPORTED_MOVEMENT_EVASION_FINE_CENTS,
    );
    expect(result.state.finance.cashCents).toBe(
      beforeCash - UNREPORTED_MOVEMENT_EVASION_FINE_CENTS,
    );
    expect(
      result.state.notices.filter((notice) => notice.code === 'AVIAN_EVASION'),
    ).toHaveLength(1);
  });

  test('a reported certified movement posts no fine or evasion notice', () => {
    const state = buildStartingState(catalog);
    const beforeCash = state.finance.cashCents;
    const result = invoke(state, {
      action: 'movement_permit',
      herdId: 'H-001',
      head: 5,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['evasion']).toBeUndefined();
    expect(data['evasionFinePosted']).toBeUndefined();
    expect(result.state.finance.cashCents).toBe(beforeCash);
    expect(result.state.extendedSystems?.livestockEvasionFines).toBeUndefined();
    expect(
      result.state.notices.some((notice) => notice.code === 'AVIAN_EVASION'),
    ).toBe(false);
  });

  test('the once-only map prevents a second fine for the same evasion event', () => {
    const first = evade(bannedFlock(buildStartingState(catalog)), 5);
    const movementId = movementEvasionFromHerd(herdById(first.state, 'H-001'));
    expect(movementId).not.toBeNull();
    expect(
      first.state.extendedSystems?.livestockEvasionFines?.[
        movementId?.movementId ?? ''
      ],
    ).toBe(true);
    const afterCash = first.state.finance.cashCents;
    const again = postEvasionFine(first.state, movementId);
    expect(again.posted).toBe(false);
    expect(again.fineCents).toBe(0);
    expect(again.state.finance.cashCents).toBe(afterCash);
  });

  test('two same-day evasions from one herd get distinct notice ids and fines', () => {
    const first = evade(bannedFlock(buildStartingState(catalog)), 3);
    const second = evade(first.state, 3);
    const ids = second.state.notices
      .filter((notice) => notice.code === 'AVIAN_EVASION')
      .map((notice) => notice.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    expect(
      Object.keys(second.state.extendedSystems?.livestockEvasionFines ?? {}),
    ).toHaveLength(2);
    expect(second.state.finance.cashCents).toBe(
      first.state.finance.cashCents - UNREPORTED_MOVEMENT_EVASION_FINE_CENTS,
    );
  });
});
