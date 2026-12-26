/** Round-14 pledged-collateral sale block on the saleable lot projection. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  COLLATERAL_PLEDGE_PREFIX,
  LIEN_PAYOFF_PREFIX,
  LIEN_RELEASE_PREFIX,
} from '../../src/farmbench/engine/lender.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r14-agent2]]
const base = await createRun({ seed: 'r14-agent2' });

function saleableLot(state: FarmState): string {
  const observation = buildObservation(state, {
    navCents: 0,
    seed: 'r14-agent2',
  });
  const lot = observation.sales?.saleableLots?.find((row) => row.quantity > 0);
  if (lot === undefined) throw new TypeError('expected a saleable lot');
  return lot.lotId;
}

function withApplications(
  state: FarmState,
  extra: readonly string[],
): FarmState {
  return {
    ...state,
    programsState: {
      ...state.programsState,
      applications: [...(state.programsState?.applications ?? []), ...extra],
      funds: state.programsState?.funds ?? {},
    },
  } as FarmState;
}

describe('round-14 pledged collateral sale block', () => {
  test('an unpledged lot carries no pledge flags', () => {
    const lotId = saleableLot(base.state);
    const observation = buildObservation(base.state, {
      navCents: 0,
      seed: 'r14-agent2',
    });
    const row = observation.sales?.saleableLots?.find(
      (lot) => lot.lotId === lotId,
    );
    expect(row?.pledged).toBeUndefined();
    expect(row?.lienReleased).toBeUndefined();
  });

  test('a pledged lot publishes pledged, then payoffReady, then lienReleased', () => {
    const lotId = saleableLot(base.state);
    const pledged = withApplications(base.state, [
      `${COLLATERAL_PLEDGE_PREFIX}${lotId}`,
    ]);
    const first = buildObservation(pledged, {
      navCents: 0,
      seed: 'r14-agent2',
    }).sales?.saleableLots?.find((lot) => lot.lotId === lotId);
    expect(first?.pledged).toBe(true);
    expect(first?.payoffReady).toBeUndefined();
    expect(first?.lienReleased).toBeUndefined();

    const payoff = withApplications(pledged, [`${LIEN_PAYOFF_PREFIX}${lotId}`]);
    const second = buildObservation(payoff, {
      navCents: 0,
      seed: 'r14-agent2',
    }).sales?.saleableLots?.find((lot) => lot.lotId === lotId);
    expect(second?.pledged).toBe(true);
    expect(second?.payoffReady).toBe(true);

    const released = withApplications(payoff, [
      `${LIEN_RELEASE_PREFIX}${lotId}`,
    ]);
    const third = buildObservation(released, {
      navCents: 0,
      seed: 'r14-agent2',
    }).sales?.saleableLots?.find((lot) => lot.lotId === lotId);
    expect(third?.pledged).toBeUndefined();
    expect(third?.lienReleased).toBe(true);
  });
});
