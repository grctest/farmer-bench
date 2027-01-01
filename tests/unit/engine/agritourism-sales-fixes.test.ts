/** Sales-readiness v2 agritourism fixes: F66-1 .. F66-8 and the status surface. */
import { describe, expect, test } from 'bun:test';
import {
  AGRITOURISM_PHASE_CAP_CENTS,
  PHASE_CAP_CENTS,
} from '../../../src/farmbench/engine/ancillary-income.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

type Session = Awaited<ReturnType<typeof openSession>>;

function at(state: FarmState, day: number, phase = 0): FarmState {
  return { ...state, clock: clockAtTick((day - 1) * 4 + phase) };
}

async function openSession(day: number, phase = 0, seed = '1') {
  const run = await createRun({ seed });
  return createSession({ ...run, state: at(run.state, day, phase) });
}

async function enrollBarn(session: Session, sumInsuredCents = 2_000_000) {
  const enrolled = await invokeTool(session, 'enroll_non_crop_policy', {
    policyId: 'barn',
    sumInsuredCents,
    deductibleCents: 1_000,
    renewalDay: 365,
  });
  expect(enrolled.code).toBe('OK');
}

describe('F66-2 agritourism has its own phase cap', () => {
  test('a 60-head u_pick pays its full engine gross, not the off-farm cap', async () => {
    expect(AGRITOURISM_PHASE_CAP_CENTS.morning).toBeGreaterThan(
      PHASE_CAP_CENTS.morning,
    );
    const session = await openSession(200, 0);
    await enrollBarn(session);
    const hosted = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 60,
    });
    expect(hosted.code).toBe('OK');
    const data = hosted.data as Record<string, unknown>;
    expect(data['revenueCents']).toBe(108_000);
    expect(data['labourCostCents']).toBe(10_800);
    expect(data['ancillaryCapped']).toBe(false);
    expect(data['remainingPhaseCapCents']).toBe(12_000);
    expect(
      session.run.state.extendedSystems?.diversified?.agritourismPhase?.cents,
    ).toBe(108_000);
    // Off-farm phase usage is kept in its own bucket.
    expect(
      session.run.state.extendedSystems?.ancillary?.recordedThisPhaseCents,
    ).toBe(0);
    assertLedgerBalanced(session.run.state.ledger);
    assertStateInvariants(session.run.state);
  });

  test('the shared 4,000,000c season ceiling still bounds agritourism', async () => {
    const session = await openSession(200, 0);
    const base = session.run.state;
    session.run = {
      ...session.run,
      state: {
        ...base,
        extendedSystems: {
          ...base.extendedSystems,
          ancillary: {
            incomeCents: 3_999_000,
            capYearIndex: base.clock.yearIndex,
            capDay: base.clock.day,
            capPhase: 'morning',
            recordedThisPhaseCents: 0,
          },
        },
      },
    } as typeof session.run;
    const hosted = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 4,
    });
    expect(hosted.code).toBe('OK');
    const data = hosted.data as Record<string, unknown>;
    expect(data['revenueCents']).toBe(1_000);
    expect(data['ancillaryCapped']).toBe(true);
  });
});

describe('F66-3 insurance refusal and status expose the cover amount', () => {
  test('INSURANCE_REQUIRED names the required cover and per-head liability', async () => {
    const session = await openSession(200, 0);
    const refused = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 21,
    });
    expect(refused.code).toBe('INSURANCE_REQUIRED');
    const data = refused.data as Record<string, unknown>;
    expect(data['requiredCents']).toBe(525_000);
    expect(data['headsRequiringPolicy']).toBe(20);
    expect(data['liabilityCentsPerHead']).toBe(25_000);
  });

  test('get_enterprise_status and the observation catalogue publish the gate', async () => {
    const session = await openSession(200, 0);
    const status = await invokeTool(session, 'get_enterprise_status', {});
    const block = (status.data as Record<string, unknown>)[
      'agritourism'
    ] as Record<string, unknown>;
    expect(block['headsRequiringPolicy']).toBe(20);
    expect(block['liabilityCentsPerHead']).toBe(25_000);
    expect(block['remainingPhaseCapCents']).toBe(120_000);
    expect(block['seasonRemainingCents']).toBe(4_000_000);
    expect(block['maxHeadsPerDay']).toBe(80);
    expect(block['ownerHoursBudget']).toBe(10);
    const offerings = block['offerings'] as Record<
      string,
      Record<string, unknown>
    >;
    expect(offerings['u_pick']?.['inSeasonToday']).toBe(true);
    expect(offerings['harvest_dinner']?.['inSeasonToday']).toBe(false);

    const obs = buildObservation(session.run.state);
    const uPick = obs.catalogues?.agritourismOfferings?.find(
      (row) => row.id === 'u_pick',
    );
    expect(uPick?.inSeasonToday).toBe(true);
    expect(uPick?.headsRequiringPolicy).toBe(20);
    expect(uPick?.liabilityCentsPerHead).toBe(25_000);
  });
});

describe('F66-4 one shared owner-hour budget and precise refusals', () => {
  test('the shared 10-hour owner budget refuses with its remaining hours', async () => {
    const session = await openSession(200, 0);
    const base = session.run.state;
    const wellbeing = base.extendedSystems?.wellbeing ?? {};
    session.run = {
      ...session.run,
      state: {
        ...base,
        extendedSystems: {
          ...base.extendedSystems,
          wellbeing: { ...wellbeing, workedHoursToday: 9.8 },
        },
      },
    } as typeof session.run;
    const refused = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 4,
    });
    expect(refused.code).toBe('CAPACITY_EXCEEDED');
    const data = refused.data as Record<string, unknown>;
    expect(data['reason']).toBe('owner_hour_conflict');
    expect(data['ownerHoursBudget']).toBe(10);
    expect(data['ownerHoursRemaining']).toBeCloseTo(0.2);
    expect(data['maxOwnerHoursPerDay']).toBeUndefined();
  });

  test('the daily head cap refusal reports headsRemaining only', async () => {
    const session = await openSession(200, 0);
    await enrollBarn(session, 2_500_000);
    const first = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 60,
    });
    expect(first.code).toBe('OK');
    const refused = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 25,
    });
    expect(refused.code).toBe('CAPACITY_EXCEEDED');
    const data = refused.data as Record<string, unknown>;
    expect(data['reason']).toBe('daily_head_cap');
    expect(data['maxHeadsPerDay']).toBe(80);
    expect(data['headsRemaining']).toBe(20);
    expect(data['maxOwnerHoursPerDay']).toBeUndefined();
  });
});

describe('F66-5 dry_run preflight', () => {
  test('dry_run returns the projection without mutating state', async () => {
    const session = await openSession(200, 0);
    const before = session.run.state.finance.cashCents;
    const preview = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 4,
      dry_run: true,
    });
    expect(preview.code).toBe('OK');
    const data = preview.data as Record<string, unknown>;
    expect(data['dryRun']).toBe(true);
    const projected = data['data'] as Record<string, unknown>;
    expect(projected['grossRevenueCents']).toBe(7_200);
    expect(projected['revenueCents']).toBe(7_200);
    expect(projected['labourCostCents']).toBe(720);
    expect(projected['ownerHours']).toBeCloseTo(0.4);
    expect(projected['remainingPhaseCapCents']).toBe(112_800);
    expect(projected['seasonRemainingCents']).toBe(3_992_800);
    expect(session.run.state.finance.cashCents).toBe(before);
  });
});

describe('F66-6 standing delta targets one named neighbour', () => {
  test('neighbourId selects the target and is echoed', async () => {
    const session = await openSession(200, 0);
    const neighbours = session.run.state.neighbours ?? [];
    const target = neighbours[5];
    expect(target).toBeDefined();
    const firstBefore = neighbours[0]?.standing ?? 0;
    const hosted = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 4,
      neighbourId: target?.id,
    });
    expect(hosted.code).toBe('OK');
    const data = hosted.data as Record<string, unknown>;
    expect(data['standingTargetId']).toBe(target?.id);
    expect(data['standingDeltaScope']).toBe('single_neighbour');
    const after = session.run.state.neighbours ?? [];
    expect(after[0]?.standing).toBe(firstBefore);
    expect(after[5]?.standing).toBe((target?.standing ?? 0) + 1);
  });

  test('an unknown neighbourId is refused', async () => {
    const session = await openSession(200, 0);
    const refused = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 4,
      neighbourId: 'neighbour-does-not-exist',
    });
    expect(refused.code).toBe('UNKNOWN_NEIGHBOUR');
  });
});

describe('F66-8 out-of-season refusal carries the season window', () => {
  test('the refusal names the opening and closing days', async () => {
    const session = await openSession(20, 0);
    const refused = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'farm_tours',
      heads: 10,
    });
    expect(refused.code).toBe('OUT_OF_SEASON');
    const data = refused.data as Record<string, unknown>;
    expect(data['day']).toBe(20);
    expect(data['seasonStartDay']).toBe(90);
    expect(data['seasonEndDay']).toBe(300);
    expect(data['nextOpenDay']).toBe(90);
  });
});

describe('F66-1 and F66-7 capped repeat event and dominance advisory', () => {
  test('a repeat event is a capped OK, not a harness fault', async () => {
    const session = await openSession(200, 0);
    const first = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 4,
    });
    expect(first.code).toBe('OK');
    const second = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 4,
    });
    expect(second.code).toBe('OK');
    expect((second.data as Record<string, unknown>)['dominanceAdvisory']).toBe(
      true,
    );
  });
});
