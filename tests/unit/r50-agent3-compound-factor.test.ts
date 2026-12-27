/** Round 50: compound disaster factor decomposition published to the desk. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/index.ts';
import { disasterRecoveryView } from '../../src/farmbench/engine/disaster-recovery-view.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#r50-agent3-compound-factor]]
const base = await createRun({ seed: 'r50-compound-factor' });

describe('compound disaster decomposition', () => {
  test('publishes the active hazard count, step and cap with the factor', () => {
    const clock = base.state.clock;
    const event = {
      id: 'EV-COMPOUND',
      eventId: 'hail',
      name: 'Compound hail',
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      startTick: clock.ticks,
      expiresAtTick: clock.ticks + 100_000,
      severity: 'high',
      affectedSystems: ['agronomy'],
      campaignId: 'hail_replant_squeeze',
      compoundFactor: 1.5,
    } as unknown as FarmState['events'][number];
    const state = {
      ...base.state,
      events: [...base.state.events, event],
    } as FarmState;
    const view = disasterRecoveryView(state);
    const row = view.events.find((entry) => entry.eventId === 'hail');
    expect(row?.compoundFactor).toBe(1.5);
    expect(row?.compoundFactorStep).toBe(0.25);
    expect(row?.compoundFactorCap).toBe(2);
    expect(typeof row?.compoundActiveHazards).toBe('number');
  });
});
