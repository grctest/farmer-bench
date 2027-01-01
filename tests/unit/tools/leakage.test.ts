/** Observation leakage. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createLedgerState,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  buildObservation,
  observationDelta,
} from '../../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { terminalNavCents } from '../../../src/farmbench/engine/state/nav.ts';

// @lat: [[unit-tools#Tool unit tests#observation leakage]]
describe('observation leakage', () => {
  /** Completed order. */
  function completedOrder(id: string, tick: number) {
    const plan = planOperation(
      { acres: 40, widthM: 200, lengthM: 809 },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const proposed = createWorkOrder({
      id,
      operation: 'plant',
      fieldId: 'F1',
      acres: 40,
      plan,
      createdTick: 0,
    });
    const active = activateWorkOrder(
      reserveWorkOrder(proposed, `M-${id}`, `W-${id}`),
      tick,
    );
    return advanceWorkOrder(active, 1_000, tick);
  }

  test('observation contains only agent-visible fields', async () => {
    const run = await createRun({ seed: 'leakage-test' });
    const observation = buildObservation(run.state) as unknown as Record<
      string,
      unknown
    >;
    expect(Object.keys(observation)).not.toContain('rngState');
    expect(Object.keys(observation)).not.toContain('futureWeather');
    expect(Object.keys(observation)).not.toContain('rawSeed');
    expect(Object.keys(observation)).not.toContain('memory');
    expect(Object.keys(observation)).not.toContain('extendedSystems');
    expect(Object.keys(observation)).not.toContain('evidence');
    expect(Object.keys(observation)).not.toContain('noticeCodes');
  });

  test('summarizes current-day activity, active alerts, and near-term deadlines', async () => {
    const run = await createRun({ seed: 'observation-summary-test' });
    const priorPosting = postLedgerEntry(
      createLedgerState(),
      clockAtTick(0),
      'Prior-day posting',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 100 },
        { accountId: 'other_income', direction: 'credit', amountCents: 100 },
      ],
    );
    const todayLedger = postLedgerEntry(
      priorPosting,
      clockAtTick(4),
      'Current-day posting',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 200 },
        { accountId: 'other_income', direction: 'credit', amountCents: 200 },
      ],
    );
    const activeEvent = {
      id: 'event-active',
      eventId: 'hail',
      name: 'Hail warning',
      day: 2,
      yearIndex: 0,
      phase: 'morning' as const,
      startTick: 4,
      expiresAtTick: 6,
      severity: 'high' as const,
      affectedSystems: ['crops'],
    };
    const expiredEvent = {
      ...activeEvent,
      id: 'event-expired',
      day: 1,
      startTick: 0,
      expiresAtTick: 4,
    };
    const state = {
      ...run.state,
      clock: clockAtTick(4),
      ledger: todayLedger,
      events: [activeEvent, expiredEvent],
      obligations: [
        {
          id: 'rent-due',
          kind: 'lease_rent' as const,
          dueDay: 4,
          amountCents: 5000,
        },
      ],
      scheduled: [
        {
          id: 'loan-due',
          kind: 'loan',
          dueYearIndex: 0,
          dueDay: 2,
          amountCents: 1000,
        },
        {
          id: 'later',
          kind: 'appointment',
          dueYearIndex: 0,
          dueDay: 10,
          amountCents: null,
        },
      ],
      workOrders: [
        completedOrder('WO-YESTERDAY', 0),
        completedOrder('WO-TODAY', 4),
      ],
    };

    const observation = buildObservation(state);

    expect(observation).toMatchObject({
      yearIndex: 0,
      day: 2,
      phase: 'morning',
      finance: {
        cashCents: run.state.finance.cashCents,
      },
    });
    expect(observation.alerts.map((alert) => alert.id)).toContain(
      'event:event-active',
    );
    expect(observation.alerts.map((alert) => alert.id)).not.toContain(
      'event:event-expired',
    );
    expect(observation.deadlines.map((deadline) => deadline.id)).toEqual([
      'lease_rent:lease-rent-home_place_40-0-1',
      'scheduled:loan-due',
      'lease_rent:obligation-rent-due',
      'obligation:rent-due',
      'filing:insurance_sales_closing',
      'insurance:rma:sales_closing',
      'lender:review:0',
      'filing:property_tax_installment_1',
      'labour_filing:minimum_wage_report:0',
    ]);
    expect(
      observation.activity.postings.map((posting) => posting.memo),
    ).toEqual(['Current-day posting']);
    expect(observation.activity.events.map((event) => event.id)).toEqual([
      'event-active',
    ]);
    expect(observation.yesterday).toEqual({
      yearIndex: 0,
      day: 1,
      postingCount: 1,
      revenueCents: 100,
      expensesCents: 0,
      netCents: 100,
      events: [
        {
          id: 'event-expired',
          eventId: 'hail',
          name: 'Hail warning',
          phase: 'morning',
          severity: 'high',
        },
      ],
      notices: [],
      completedWorkOrders: [
        {
          id: 'WO-YESTERDAY',
          operation: 'plant',
          fieldId: 'F1',
          acres: 40,
        },
      ],
    });
  });

  test('phase deltas include changed records and omit unchanged history', async () => {
    const run = await createRun({ seed: 'observation-delta-test' });
    const previousState = run.state;
    const currentState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        cashCents: run.state.finance.cashCents + 100,
      },
      events: [
        {
          id: 'event-new',
          eventId: 'rain',
          name: 'Rain started',
          day: run.state.clock.day,
          yearIndex: run.state.clock.yearIndex,
          phase: run.state.clock.phase,
          startTick: run.state.clock.ticks,
          expiresAtTick: run.state.clock.ticks + 1,
          severity: 'medium' as const,
          affectedSystems: ['weather'],
        },
      ],
    };

    const previous = buildObservation(previousState);
    const current = buildObservation(currentState);

    const delta = observationDelta(previous, current);
    if (!('changes' in delta)) throw new Error('phase delta missing changes');
    // Per-run NAV telemetry rides the finance delta alongside cash movement.
    expect(delta.financeDelta).toEqual({
      cashCents: 100,
      navCents:
        terminalNavCents(currentState) - terminalNavCents(previousState),
    });
    expect(delta.changes).toMatchObject({
      alerts: {
        added: [{ id: 'event:event-new' }],
      },
      events: {
        added: [{ id: 'event-new' }],
      },
    });
    expect(delta.changes).not.toHaveProperty('fields');
    expect(observationDelta(current, current)).not.toHaveProperty('changes');
  });

  test('does not silently truncate active events', async () => {
    const run = await createRun({ seed: 'observation-no-truncation-test' });
    const events = Array.from({ length: 20 }, (_, index) => ({
      id: `event-${String(index).padStart(2, '0')}`,
      eventId: 'rain',
      name: `Rain event ${index}`,
      day: run.state.clock.day,
      yearIndex: run.state.clock.yearIndex,
      phase: run.state.clock.phase,
      startTick: run.state.clock.ticks,
      expiresAtTick: run.state.clock.ticks + 1,
      severity: 'low' as const,
      affectedSystems: ['weather'],
    }));

    const observation = buildObservation({ ...run.state, events });

    expect(
      observation.alerts.filter((alert) => alert.id.startsWith('event:')),
    ).toHaveLength(20);
    expect(observation.alerts.length).toBeGreaterThanOrEqual(20);
    expect(observation.activity.events).toHaveLength(20);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(advanceWorkOrder).not.toBeAny();
expectTypeOf(buildObservation).not.toBeAny();
expectTypeOf(clockAtTick).not.toBeAny();
expectTypeOf(createLedgerState).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(observationDelta).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(terminalNavCents).not.toBeAny();
