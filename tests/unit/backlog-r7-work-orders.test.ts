/** Round-7 work-order observation fields: capacity phases, truck slots, day ages. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r7-work-orders]]
const base = await createRun({ seed: 'r7-work-orders' });

describe('round-7 work-order observation fields', () => {
  test('capacity publishes the phase, per-phase budgets and truck slots', () => {
    const observation = buildObservation(base.state, {
      navCents: 0,
      seed: 'r7-work-orders',
    });
    const capacity = observation.capacity;
    expect(capacity.phase).toBe(base.state.clock.phase);
    expect(capacity.phases?.length).toBe(4);
    expect(capacity.phases?.[0]?.phase).toBe('morning');
    expect(typeof capacity.windowHours).toBe('number');
    expect(typeof capacity.fieldHours).toBe('number');
    expect(typeof capacity.crewHours).toBe('number');
    expect(typeof capacity.machineHours).toBe('number');
    expect(typeof capacity.truckHours).toBe('number');
    expect(capacity.truckSlots).toBeGreaterThanOrEqual(0);
    expect(capacity.truckSlotsBound).toBeGreaterThanOrEqual(0);
    expect(capacity.truckSlotsFree).toBeGreaterThanOrEqual(0);
  });

  test('a queued order publishes day-based ages beside the tick ages', () => {
    const template = base.state.workOrders[0] as unknown as Record<
      string,
      unknown
    >;
    const queued = {
      ...(template ?? {}),
      id: 'WO-R7',
      operation: 'till',
      fieldId: base.state.fields[0]?.id ?? 'F-001',
      acres: 10,
      priority: 5,
      createdTick: 40,
      status: 'queued',
      progressPct: 0,
      machineId: null,
      operatorId: null,
      pausedReason: null,
      pausedDay: null,
      dueDay: null,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
    };
    const state = {
      ...base.state,
      workOrders: [queued],
    } as unknown as FarmState;
    const observation = buildObservation(state, {
      navCents: 0,
      seed: 'r7-work-orders',
    });
    const row = observation.workOrders.find((entry) => entry.id === 'WO-R7');
    expect(row?.createdDay).toBe(11);
    expect(row?.createdYearIndex).toBe(0);
    expect(row?.fairness?.waitTicks).toBeGreaterThanOrEqual(0);
    expect(typeof row?.fairness?.waitDays).toBe('number');
  });
});
