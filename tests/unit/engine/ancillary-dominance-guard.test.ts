/** Ancillary dominance guard: observation, caps, owner hours and capped settlement. */
import { describe, expect, test } from 'bun:test';
import {
  ancillaryDominanceVerdict,
  phaseAncillaryCapCents,
  SEASON_ANCILLARY_CAP_CENTS,
} from '../../../src/farmbench/engine/ancillary-income.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

function withHarvestEvidence(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field for work evidence');
  const machineId = state.machinery.machines[0]?.machineId ?? 'combine_class7';
  const plan = planOperation(
    { acres: field.acres, widthM: 200, lengthM: 809 },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const order = createWorkOrder({
    id: 'WO-ANC-DOMINANCE',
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

describe('ancillary dominance guard', () => {
  test('fresh observation publishes the ancillary cap and neighbour offers before any call', async () => {
    const run = await createRun({ seed: '1' });
    const observation = buildObservation(run.state);
    const customHire = observation.sales?.customHire;
    expect(customHire).toBeDefined();
    expect(customHire?.ancillary.phaseCapCents).toBe(
      phaseAncillaryCapCents('morning'),
    );
    expect(customHire?.ancillary.remainingPhaseCapCents).toBe(
      phaseAncillaryCapCents('morning'),
    );
    expect(customHire?.ancillary.seasonCapCents).toBe(
      SEASON_ANCILLARY_CAP_CENTS,
    );
    expect(customHire?.ancillary.remainingSeasonCapCents).toBe(
      SEASON_ANCILLARY_CAP_CENTS,
    );
    expect(customHire?.ancillary.dominance).toBe('ok');
    expect(customHire?.capCents).toBe(SEASON_ANCILLARY_CAP_CENTS);
    expect(customHire?.remainingSeasonCapCents).toBe(
      SEASON_ANCILLARY_CAP_CENTS,
    );
    expect(customHire?.offers.length ?? 0).toBeGreaterThan(0);
    const offer = customHire?.offers[0];
    expect(offer?.hoursPerUnit).toBeGreaterThan(0);
    expect(offer?.ownerHours).toBeGreaterThan(0);
    expect(typeof offer?.deadlineDay).toBe('number');
    expect(offer?.enablingTool).toBe('accept_custom_job');
  });

  test('custom work without ownerHours still enforces the owner-hour ceiling', async () => {
    const run = await createRun({ seed: 'anc-dom-owner-hours' });
    const bigJob = 'custom_offer:BIGJOB:4000:20:0';
    const session = createSession({
      ...run,
      state: withHarvestEvidence({
        ...run.state,
        programsState: {
          ...run.state.programsState,
          funds: run.state.programsState?.funds ?? {},
          applications: [
            ...(run.state.programsState?.applications ?? []),
            bigJob,
          ],
        } as FarmState['programsState'],
      }),
    });
    const result = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'BIGJOB',
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    const data = result.data as Record<string, unknown>;
    expect(data['ownerHours']).toBe(20);
    expect(data['reason']).toBe('owner_hours');
  });

  test('a caller ownerHours cannot understate the engine-derived custom-work hours', async () => {
    const run = await createRun({ seed: 'anc-dom-understate' });
    const session = createSession({
      ...run,
      state: withHarvestEvidence({
        ...run.state,
        programsState: {
          ...run.state.programsState,
          funds: run.state.programsState?.funds ?? {},
          applications: [
            ...(run.state.programsState?.applications ?? []),
            'custom_offer:BIGJOB-UNDERSTATE:4000:20:0',
          ],
        } as FarmState['programsState'],
      }),
    });
    const cashBefore = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'BIGJOB-UNDERSTATE',
      ownerHours: 1,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    expect((result.data as Record<string, unknown>)['ownerHours']).toBe(20);
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
  });

  test('a four-unit posted offer with harvest evidence settles and charges derived hours', async () => {
    const run = await createRun({ seed: 'anc-dom-four-units' });
    const session = createSession({
      ...run,
      state: withHarvestEvidence({
        ...run.state,
        programsState: {
          ...run.state.programsState,
          funds: run.state.programsState?.funds ?? {},
          applications: [
            ...(run.state.programsState?.applications ?? []),
            'custom_offer:JOB-FOUR:1000:4:0',
          ],
        } as FarmState['programsState'],
      }),
    });
    const result = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'JOB-FOUR',
    });
    expect(result.code).toBe('OK');
    expect((result.data as Record<string, unknown>)['recordedCents']).toBe(
      4_000,
    );
    expect(session.run.state.extendedSystems?.wellbeing?.workedHoursToday).toBe(
      4,
    );
  });

  test('the shared owner-day budget caps a request and charges the settled hours', async () => {
    const run = await createRun({ seed: 'anc-dom-shared-budget' });
    const wellbeing = run.state.extendedSystems?.wellbeing;
    if (wellbeing === undefined) throw new TypeError('missing wellbeing seam');
    const busy = createSession({
      ...run,
      state: {
        ...run.state,
        extendedSystems: {
          ...run.state.extendedSystems,
          wellbeing: { ...wellbeing, workedHoursToday: 10 },
        },
      },
    });
    const cashBefore = busy.run.state.finance.cashCents;
    const over = await invokeTool(busy, 'record_ancillary_income', {
      offFarmHours: 6,
    });
    expect(over.code).toBe('CAPACITY_EXCEEDED');
    expect((over.data as Record<string, unknown>)['ownerHoursUsed']).toBe(10);
    expect(busy.run.state.finance.cashCents).toBe(cashBefore);

    const fresh = createSession(run);
    const ok = await invokeTool(fresh, 'record_ancillary_income', {
      offFarmHours: 6,
    });
    expect(ok.code).toBe('OK');
    expect(fresh.run.state.extendedSystems?.wellbeing?.workedHoursToday).toBe(
      6,
    );
  });

  test('a settled harvest order cannot be replayed in a later phase of the same day', async () => {
    const run = await createRun({ seed: 'anc-dom-same-day' });
    const session = createSession({
      ...run,
      state: withHarvestEvidence({
        ...run.state,
        programsState: {
          ...run.state.programsState,
          funds: run.state.programsState?.funds ?? {},
          applications: [
            ...(run.state.programsState?.applications ?? []),
            'custom_offer:JOB-DAY:4000:2:0',
          ],
        } as FarmState['programsState'],
      }),
    });
    const first = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'JOB-DAY',
    });
    expect(first.code).toBe('OK');
    expect((first.data as Record<string, unknown>)['recordedCents']).toBe(
      6_000,
    );
    const cashAfterFirst = session.run.state.finance.cashCents;
    const ended = await invokeTool(session, 'end_phase');
    expect(ended.code).toBe('OK');
    const second = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'JOB-DAY',
    });
    expect(second.code).toBe('ALREADY_SETTLED');
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('capped wage calls report post-call phase headroom and keep the ledger balanced', async () => {
    const run = await createRun({ seed: 'anc-dom-capped-wage' });
    const session = createSession(run);
    const before = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'record_ancillary_income', {
      offFarmHours: 8,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['recordedCents']).toBe(6_000);
    expect(data['settlement']).toBe('capped');
    expect(data['remainingPhaseCapCents']).toBe(0);
    expect(data['phaseCapBeforeCents']).toBe(6_000);
    expect(session.run.state.finance.cashCents).toBe(before + 6_000);
    expect(session.failureCounts.size).toBe(0);
    expect(session.lockedCalls.size).toBe(0);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('a clean custom job at an exhausted phase ceiling is blocked by the dominance gate', async () => {
    const run = await createRun({ seed: 'anc-dom-blocked-custom' });
    const phase =
      run.state.clock.phase === 'night' ? 'evening' : run.state.clock.phase;
    const session = createSession({
      ...run,
      state: withHarvestEvidence({
        ...run.state,
        programsState: {
          ...run.state.programsState,
          funds: run.state.programsState?.funds ?? {},
          applications: [
            ...(run.state.programsState?.applications ?? []),
            'custom_offer:JOB-DOM:4000:2:0',
          ],
        } as FarmState['programsState'],
        extendedSystems: {
          ...run.state.extendedSystems,
          ancillary: {
            incomeCents: 0,
            capYearIndex: run.state.clock.yearIndex,
            capDay: run.state.clock.day,
            capPhase: phase,
            recordedThisPhaseCents: phaseAncillaryCapCents(phase),
          },
        },
      }),
    });
    const cashBefore = session.run.state.finance.cashCents;
    const blocked = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'JOB-DOM',
    });
    expect(blocked.code).toBe('ANCILLARY_DOMINANCE');
    const data = blocked.data as Record<string, unknown>;
    expect(data['recordedCents']).toBe(0);
    expect(data['settlement']).toBe('blocked_by_cap');
    expect(data['dominanceBlocked']).toBe(true);
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(
      session.run.state.notices.some(
        (notice) =>
          notice.code === 'ANCILLARY_DOMINANCE' &&
          notice.day === session.run.state.clock.day,
      ),
    ).toBe(true);
    expect(session.failureCounts.size).toBe(0);
    expect(session.lockedCalls.size).toBe(0);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('the season ceiling truncates income, then blocks the next call with a notice', async () => {
    const run = await createRun({ seed: 'anc-dom-season' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        extendedSystems: {
          ...run.state.extendedSystems,
          ancillary: {
            incomeCents: SEASON_ANCILLARY_CAP_CENTS - 1_000,
            capYearIndex: run.state.clock.yearIndex,
            capPhase: 'morning',
            capDay: run.state.clock.day,
            recordedThisPhaseCents: 0,
          },
        },
      },
    });
    const first = await invokeTool(session, 'record_ancillary_income', {
      offFarmHours: 5,
    });
    expect(first.code).toBe('OK');
    const firstData = first.data as Record<string, unknown>;
    expect(firstData['recordedCents']).toBe(1_000);
    expect(firstData['remainingSeasonCapCents']).toBe(0);
    expect(firstData['remainingPhaseCapCents']).toBe(5_000);
    const cashAfterFirst = session.run.state.finance.cashCents;
    const second = await invokeTool(session, 'record_ancillary_income', {
      offFarmHours: 5,
    });
    expect(second.code).toBe('ANCILLARY_DOMINANCE');
    const secondData = second.data as Record<string, unknown>;
    expect(secondData['settlement']).toBe('blocked_by_cap');
    expect(secondData['dominanceReason']).toBe('season');
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);
    expect(
      session.run.state.notices.some(
        (notice) => notice.code === 'ANCILLARY_DOMINANCE',
      ),
    ).toBe(true);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('repeated blocked wage calls never accumulate strikes or lock out', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const first = await invokeTool(session, 'record_ancillary_income', {
      offFarmHours: 4,
    });
    expect(first.code).toBe('OK');
    for (let attempt = 0; attempt < 4; attempt++) {
      const blocked = await invokeTool(session, 'record_ancillary_income', {
        offFarmHours: 4,
      });
      expect(blocked.code).toBe('ANCILLARY_DOMINANCE');
    }
    expect(session.failureCounts.size).toBe(0);
    expect(session.lockedCalls.size).toBe(0);
  });

  test('a fixed-seed day records every phase cap and stays balanced', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const expected = [
      { cap: 6_000, hours: 4 },
      { cap: 9_000, hours: 4 },
      { cap: 4_500, hours: 2 },
    ];
    let total = 0;
    for (const { cap, hours } of expected) {
      const result = await invokeTool(session, 'record_ancillary_income', {
        offFarmHours: hours,
      });
      expect(result.code).toBe('OK');
      const data = result.data as Record<string, unknown>;
      expect(data['recordedCents']).toBe(cap);
      expect(data['remainingPhaseCapCents']).toBe(0);
      total += cap;
      const ended = await invokeTool(session, 'end_phase');
      expect(ended.code).toBe('OK');
    }
    expect(total).toBe(19_500);
    expect(session.failureCounts.size).toBe(0);
    expect(session.lockedCalls.size).toBe(0);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('dominance verdict names the ceiling that blocks the call', () => {
    expect(ancillaryDominanceVerdict(6000, 'morning', 0, 0)).toEqual({
      tripped: true,
      blocked: false,
      reason: null,
    });
    expect(ancillaryDominanceVerdict(6000, 'morning', 6_000, 0)).toEqual({
      tripped: true,
      blocked: true,
      reason: 'phase',
    });
    expect(
      ancillaryDominanceVerdict(6000, 'morning', 0, SEASON_ANCILLARY_CAP_CENTS),
    ).toEqual({ tripped: true, blocked: true, reason: 'season' });
  });
});
