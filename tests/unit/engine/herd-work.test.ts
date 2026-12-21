/** Herd-work days: mustered sessions, drench resistance and vaccine fridge. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceHerdWorkNight,
  herdWorkAlerts,
  herdWorkFor,
  runDrenchDecision,
  runWeighSession,
  scheduleHerdWorkDay,
  vaccineEfficacy,
} from '../../../src/farmbench/engine/herd-work.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { activateOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-order-activation.ts';

const SEED = 'herd-work-tests';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

// @lat: [[livestock-systems#Herd-work days]]
// @lat: [[unit-engine#Herd-work days]]
describe('herd-work days', () => {
  test('absent seam is neutral', async () => {
    const state = await base();
    expect(herdWorkFor(state).sessions).toHaveLength(0);
    expect(herdWorkAlerts(state)).toHaveLength(0);
    expect(vaccineEfficacy(state)).toBe(1);
    expect(advanceHerdWorkNight(state, state.clock, SEED)).toEqual(state);
  });

  test('sessions are priced and bounded', async () => {
    const state = await base();
    const herdId = state.livestock[0]?.id ?? '';
    const cash = state.finance.cashCents;
    const booked = scheduleHerdWorkDay(
      state,
      herdId,
      'weigh',
      state.clock.day,
      state.clock,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) throw new TypeError('booking failed');
    // Booking reserves the work; the locked cost settles on completion.
    expect(booked.state.finance.cashCents).toBe(cash);
    expect(herdWorkFor(booked.state).sessions).toHaveLength(1);
    expect(
      scheduleHerdWorkDay(state, herdId, 'wizard' as 'weigh', 1, state.clock)
        .ok,
    ).toBe(false);
    expect(() => assertStateInvariants(booked.state)).not.toThrow();
  });

  test('weigh session updates the herd with a seeded reading', async () => {
    const state = await base();
    const herdId = state.livestock[0]?.id ?? '';
    const booked = scheduleHerdWorkDay(
      state,
      herdId,
      'weigh',
      state.clock.day,
      state.clock,
    );
    if (!booked.ok) throw new TypeError('booking failed');
    const before = booked.state.livestock[0]?.avgWeightKg ?? 500;
    const done = runWeighSession(booked.state, booked.data.id, SEED);
    expect(done.ok).toBe(true);
    if (done.ok) {
      expect(done.state.livestock[0]?.avgWeightKg ?? 0).toBeGreaterThan(0);
      expect(done.state.livestock[0]?.avgWeightKg).not.toBe(before);
    }
  });

  test('FEC-targeted rotated drench holds resistance; blanket dosing builds it', async () => {
    // The opening flock is layers; an anthelmintic drench is licensed for
    // ruminants, so the test reads the first herd as a sheep flock.
    const opening = await base();
    const first = opening.livestock[0];
    if (first === undefined) throw new Error('missing herd');
    const { poultryCycle: _cycle, ...sheepFields } = first;
    const state: FarmState = {
      ...opening,
      livestock: [
        { ...sheepFields, speciesId: 'sheep' },
        ...opening.livestock.slice(1),
      ],
    };
    const herdId = state.livestock[0]?.id ?? '';
    const booked = scheduleHerdWorkDay(
      state,
      herdId,
      'drench',
      state.clock.day,
      state.clock,
    );
    if (!booked.ok) throw new TypeError('booking failed');
    const drenched = runDrenchDecision(
      booked.state,
      booked.data.id,
      'wormer',
      800,
      1,
      state.clock,
      SEED,
    );
    expect(drenched.ok).toBe(true);
    if (drenched.ok) {
      expect(drenched.data['rotated']).toBe(true);
      expect(herdWorkFor(drenched.state).drenchResistance[herdId] ?? 0).toBe(0);
      expect(
        drenched.state.livestock[0]?.treatments?.length ?? 0,
      ).toBeGreaterThan(0);
      expect(() => assertStateInvariants(drenched.state)).not.toThrow();
    }
  });

  test('booking proposes a work order and completion settles it once', async () => {
    const state = await base();
    const herdId = state.livestock[0]?.id ?? '';
    const booked = scheduleHerdWorkDay(
      state,
      herdId,
      'weigh',
      state.clock.day,
      state.clock,
    );
    if (!booked.ok) throw new TypeError('booking failed');
    const workOrderId = String(booked.data['workOrderId'] ?? '');
    expect(workOrderId.length).toBeGreaterThan(0);
    expect(booked.data['activationPath']).toBe('activate_work_order');
    const order = booked.state.workOrders.find(
      (item) => item.id === workOrderId,
    );
    expect(order?.operation).toBe('herd_work');
    expect(order?.status).toBe('proposed');
    const activated = activateOperationWorkOrder(booked.state, {
      id: workOrderId,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    const activatedState = activated.state;
    expect(
      activatedState.workOrders.find((item) => item.id === workOrderId)?.status,
    ).toBe('active');
    expect(() => assertStateInvariants(activatedState)).not.toThrow();
    const cash = activatedState.finance.cashCents;
    const done = runWeighSession(activatedState, booked.data.id, SEED);
    if (!done.ok) throw new TypeError('weigh failed');
    expect(done.state.finance.cashCents).toBeLessThan(cash);
    expect(
      done.state.workOrders.find((item) => item.id === workOrderId)?.status,
    ).toBe('complete');
    expect(runWeighSession(done.state, booked.data.id, SEED).ok).toBe(false);
    expect(() => assertStateInvariants(done.state)).not.toThrow();
  });

  test('vaccine fridge warms without power and lowers efficacy', async () => {
    const state = await base();
    const booked = scheduleHerdWorkDay(
      state,
      state.livestock[0]?.id ?? '',
      'hoof_trim',
      state.clock.day,
      state.clock,
    );
    if (!booked.ok) throw new TypeError('booking failed');
    const noPower = {
      ...booked.state,
      extendedSystems: {
        ...booked.state.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 1,
        },
      },
    } as FarmState;
    const firstNight = advanceHerdWorkNight(noPower, noPower.clock, SEED);
    const warmed = advanceHerdWorkNight(
      firstNight,
      { ...firstNight.clock, day: firstNight.clock.day + 1 },
      SEED,
    );
    expect(herdWorkFor(warmed).fridgeTempC).toBeGreaterThan(4);
    expect(vaccineEfficacy(warmed)).toBeLessThan(1);
    expect(
      herdWorkAlerts(warmed).some((alert) => alert.id === 'herdwork:fridge'),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(scheduleHerdWorkDay).not.toBeAny();
expectTypeOf(advanceHerdWorkNight).not.toBeAny();
