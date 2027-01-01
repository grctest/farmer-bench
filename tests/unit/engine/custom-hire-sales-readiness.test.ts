/** Sales-readiness v2 regressions for the custom-hire / ancillary loop. */
import { describe, expect, test } from 'bun:test';
import {
  PHASE_CAP_CENTS,
  phaseAncillaryCapCents,
} from '../../../src/farmbench/engine/ancillary-income.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

function withHarvestEvidence(state: FarmState, id: string): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field for work evidence');
  const machineId = state.machinery.machines[0]?.machineId ?? 'combine_class7';
  const plan = planOperation(
    { acres: field.acres, widthM: 200, lengthM: 809 },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const order = createWorkOrder({
    id,
    operation: 'harvest',
    fieldId: field.id,
    acres: field.acres,
    plan,
    createdTick: state.clock.ticks,
  });
  return {
    ...state,
    workOrders: [
      ...state.workOrders,
      {
        ...order,
        status: 'complete',
        progressPct: 100,
        effectData: { kind: 'harvest_crop' as const, cropId: 'corn' },
        machineId,
        lastMachineId: machineId,
        lastProgressHours: 1,
        lastProgressTick: state.clock.ticks,
      } as unknown as (typeof state.workOrders)[number],
    ],
  };
}

describe('custom-hire sales readiness regressions', () => {
  test('caller cost arguments are refused and margin uses the published basis', async () => {
    const run = await createRun({ seed: 'sales57-margin' });
    const session = createSession({
      ...run,
      state: withHarvestEvidence(
        {
          ...run.state,
          programsState: {
            ...run.state.programsState,
            funds: run.state.programsState?.funds ?? {},
            applications: [
              ...(run.state.programsState?.applications ?? []),
              'custom_offer:MARGIN-JOB:3375:1:0',
            ],
          } as FarmState['programsState'],
        },
        'WO-MARGIN',
      ),
    });
    const rejected = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'MARGIN-JOB',
      workOrderId: 'WO-MARGIN',
      fuelCents: 500,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    const settled = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'MARGIN-JOB',
      workOrderId: 'WO-MARGIN',
    });
    expect(settled.code).toBe('OK');
    const data = settled.data as Record<string, unknown>;
    expect(data['costCents']).toBe(900);
    expect(data['marginCents']).toBe(3375 - 900);
    expect(data['uncappedMarginCents']).toBe(3375 - 900);
    expect(data['netCents']).toBe(2475);
  });

  test('on-time custom work credits the contractor and named neighbour once', async () => {
    const run = await createRun({ seed: 'sales57-standing' });
    const session = createSession({
      ...run,
      state: withHarvestEvidence(
        {
          ...run.state,
          programsState: {
            ...run.state.programsState,
            funds: run.state.programsState?.funds ?? {},
            applications: [
              ...(run.state.programsState?.applications ?? []),
              'custom_offer:STANDING-JOB:30000:1:0',
            ],
          } as FarmState['programsState'],
        },
        'WO-STANDING',
      ),
    });
    const contractorBefore =
      session.run.state.reputation?.counterparties.contractor?.score ?? 50;
    const neighbourBefore =
      session.run.state.neighbours?.find(
        (neighbour) => neighbour.id === 'neighbour-hansen',
      )?.standing ?? 50;
    const settled = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'STANDING-JOB',
      workOrderId: 'WO-STANDING',
      clientId: 'neighbour:neighbour-hansen',
    });
    expect(settled.code).toBe('OK');
    expect(
      session.run.state.reputation?.counterparties.contractor?.score ?? 0,
    ).toBeGreaterThanOrEqual(contractorBefore);
    expect(
      session.run.state.reputation?.counterparties.contractor
        ?.saleRevenueCents ?? 0,
    ).toBeGreaterThan(0);
    expect(
      session.run.state.neighbours?.find(
        (neighbour) => neighbour.id === 'neighbour-hansen',
      )?.standing ?? 0,
    ).toBe(neighbourBefore + 1);
    const replay = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'STANDING-JOB',
      workOrderId: 'WO-STANDING',
      clientId: 'neighbour:neighbour-hansen',
    });
    expect(replay.code).toBe('ALREADY_SETTLED');
    expect(
      session.run.state.reputation?.counterparties.contractor
        ?.saleRevenueCents ?? 0,
    ).toBeGreaterThan(0);
  });

  test('a posted offer persists its deadline and lateness is derived from it', async () => {
    const run = await createRun({ seed: 'sales57-deadline' });
    const session = createSession(run);
    const posted = await invokeTool(session, 'post_custom_offer', {
      offerId: 'DEADLINE-JOB',
    });
    expect(posted.code).toBe('OK');
    expect((posted.data as Record<string, unknown>)['deadlineDay']).toBe(7);
    const later = clockAtTick(32);
    const sessionLater = createSession({
      ...session.run,
      state: withHarvestEvidence(
        {
          ...session.run.state,
          clock: later,
          extendedSystems: {
            ...session.run.state.extendedSystems,
            wellbeing: {
              ...(session.run.state.extendedSystems?.wellbeing ?? {
                workedHoursToday: 0,
              }),
              workedHoursToday: 0,
            },
          },
        },
        'WO-DEADLINE',
      ),
    });
    const settled = await invokeTool(sessionLater, 'record_ancillary_income', {
      offerId: 'DEADLINE-JOB',
      workOrderId: 'WO-DEADLINE',
      clientId: 'neighbour:neighbour-hansen',
    });
    expect(settled.code).toBe('OK');
    const data = settled.data as Record<string, unknown>;
    expect(data['daysLate']).toBe(2);
    expect(data['liabilityCents'] as number).toBeGreaterThan(0);
  });

  test('quote_custom_job publishes liability and cap headroom up front', async () => {
    const run = await createRun({ seed: 'sales57-quote' });
    const session = createSession(run);
    const quote = await invokeTool(session, 'quote_custom_job', {});
    expect(quote.code).toBe('OK');
    const quoteData = quote.data as Record<string, unknown>;
    expect(quoteData['remainingPhaseCapCents']).toBe(
      phaseAncillaryCapCents('morning'),
    );
    expect(quoteData['remainingSeasonCapCents']).toBe(4_000_000);
    const offers = quoteData['offers'] as { offerId: string }[];
    const one = await invokeTool(session, 'quote_custom_job', {
      offerId: offers[0]?.offerId,
    });
    const oneData = one.data as Record<string, unknown>;
    expect(oneData['lateLiabilityCents']).toBe(0);
    expect(oneData['remainingPhaseCapCents']).toBe(
      phaseAncillaryCapCents('morning'),
    );
  });

  test('accept_custom_job posts the full late claim when the cap truncates revenue', async () => {
    const run = await createRun({ seed: 'sales57-unclipped' });
    const session = createSession(run);
    const posted = await invokeTool(session, 'post_custom_offer', {
      offerId: 'CLIP-JOB',
      clientId: 'neighbour-hansen',
    });
    expect(posted.code).toBe('OK');
    const phase =
      session.run.state.clock.phase === 'night'
        ? 'evening'
        : session.run.state.clock.phase;
    const state = withHarvestEvidence(
      {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          ancillary: {
            incomeCents: 0,
            capYearIndex: session.run.state.clock.yearIndex,
            capDay: session.run.state.clock.day,
            capPhase: phase,
            recordedThisPhaseCents: phaseAncillaryCapCents(phase) - 1_000,
          },
        },
      },
      'WO-CLIP',
    );
    const clipped = createSession({ ...session.run, state });
    const accepted = await invokeTool(clipped, 'accept_custom_job', {
      offerId: 'CLIP-JOB',
      workOrderId: 'WO-CLIP',
      daysLate: 3,
    });
    expect(accepted.code).toBe('OK');
    const data = accepted.data as Record<string, unknown>;
    expect(data['revenueCents']).toBe(1_000);
    // 3375 x 1 x (0.25 + 0.30) = 1856, not clipped to the 1000 revenue.
    const claim = Math.round(3375 * 0.55);
    expect(data['liabilityCents']).toBe(claim);
    expect(accountBalanceCents(clipped.run.state.ledger, 'losses')).toBe(claim);
  });

  test('the unreachable night phase cap is not published', () => {
    expect(Object.keys(PHASE_CAP_CENTS)).toEqual([
      'morning',
      'afternoon',
      'evening',
    ]);
    expect(() => phaseAncillaryCapCents('night' as never)).toThrow(
      'unknown ancillary phase: night',
    );
  });
});
