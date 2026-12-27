/** Round-45d: disaster events publish their contributing hazard names. */
import { describe, expect, test } from 'bun:test';
import { disasterRecoveryView } from '../../src/farmbench/engine/disaster-recovery-view.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r45d-agent1]]
const base = await createRun({ seed: 'r45d-disaster-hazards' });

function withEvent(eventId: string, campaignId?: string): FarmState {
  const state = base.state;
  return {
    ...state,
    events: [
      ...state.events,
      {
        eventId,
        name: eventId,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        phase: state.clock.phase,
        startTick: Math.max(0, state.clock.ticks - 1),
        expiresAtTick: state.clock.ticks + 100,
        severity: 'high',
        affectedSystems: ['agronomy'],
        ...(campaignId === undefined ? {} : { campaignId }),
      },
    ],
  };
}

describe('disaster event contributing hazards', () => {
  test('lists the campaign steps as contributing hazards', () => {
    const view = disasterRecoveryView(withEvent('derecho', 'derecho_recovery'));
    const event = view.events.find((candidate) => candidate.eventId === 'derecho');
    expect(event?.contributingHazards).toEqual([
      'derecho',
      'power_outage',
      'flood',
      'price_spike',
    ]);
    expect(event?.campaignName).toBe('Derecho, outage and market spike');
  });

  test('falls back to the event id when no campaign is attached', () => {
    const view = disasterRecoveryView(withEvent('drought'));
    const event = view.events.find((candidate) => candidate.eventId === 'drought');
    expect(event?.contributingHazards).toEqual(['drought']);
    expect(event?.campaignName).toBeUndefined();
  });
});
