/** Herd-work session cap: completed sessions must not block future bookings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  herdWorkFor,
  MAX_HERD_SESSIONS,
  runWeighSession,
  scheduleHerdWorkDay,
} from '../../../src/farmbench/engine/herd-work.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const SEED = 'herd-work-session-cap';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

// @lat: [[livestock-systems#Herd-work days]]
describe('herd-work session cap', () => {
  test('completed sessions retire so a later booking succeeds', async () => {
    let state = await base();
    const herdId = state.livestock[0]?.id ?? '';
    for (let index = 0; index < MAX_HERD_SESSIONS; index += 1) {
      const booked = scheduleHerdWorkDay(
        state,
        herdId,
        'weigh',
        state.clock.day,
        state.clock,
      );
      expect(booked.ok).toBe(true);
      if (!booked.ok) return;
      const completed = runWeighSession(booked.state, booked.data.id, SEED);
      expect(completed.ok).toBe(true);
      if (!completed.ok) return;
      state = {
        ...completed.state,
        clock: clockAtTick(completed.state.clock.ticks + 4),
      };
    }
    expect(
      herdWorkFor(state).sessions.every((session) => session.complete),
    ).toBe(true);

    const next = scheduleHerdWorkDay(
      state,
      herdId,
      'weigh',
      state.clock.day,
      state.clock,
    );
    expect(next.ok).toBe(true);
    if (!next.ok) return;
    const sessions = herdWorkFor(next.state).sessions;
    expect(sessions.length).toBeLessThanOrEqual(MAX_HERD_SESSIONS);
    expect(new Set(sessions.map((session) => session.id)).size).toBe(
      sessions.length,
    );
    expect(() => assertStateInvariants(next.state)).not.toThrow();
  });

  test('active sessions still hit the cap', async () => {
    let state = await base();
    const herdId = state.livestock[0]?.id ?? '';
    for (let index = 0; index < MAX_HERD_SESSIONS; index += 1) {
      const booked = scheduleHerdWorkDay(
        state,
        herdId,
        'weigh',
        state.clock.day,
        state.clock,
      );
      expect(booked.ok).toBe(true);
      if (!booked.ok) return;
      state = booked.state;
    }
    const refused = scheduleHerdWorkDay(
      state,
      herdId,
      'weigh',
      state.clock.day,
      state.clock,
    );
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('RECORD_CAP_EXCEEDED');
  });
});
