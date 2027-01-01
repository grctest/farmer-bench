/** Insurance dates come from the policy record; appeal and force-majeure copy from the engine. */
import { describe, expect, test } from 'bun:test';
import {
  RMA_DEADLINES,
  rmaDeadlineRunDay,
} from '../../../src/farmbench/engine/calibrated-finance.ts';
import {
  DISASTER_AID_NOTICE_DAYS,
  FORAGE_DISASTER_EVENTS,
} from '../../../src/farmbench/engine/disaster-aid.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createInsurancePolicy,
  INSURANCE_APPEAL_POLICY,
  insuranceAppealDecision,
  insuranceAppealPolicyText,
  insuranceForceMajeureEventIds,
  insuranceForceMajeurePolicy,
  insuranceForceMajeurePolicyText,
  PREVENTED_PLANTING_EVENT_IDS,
  policyDeadlineDay,
  RMA_INSURANCE_DEADLINES,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import { acreageReportKey } from '../../../src/farmbench/engine/programs.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { insuranceToolEntries } from '../../../src/farmbench/tools/registry/insurance.ts';

// @lat: [[unit-engine#Engine unit tests#enh-insurance-policy-authority]]
function invokeInsurance(state: FarmState, name: string, args: unknown) {
  const entry = insuranceToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing insurance tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

function onDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      ticks: state.clock.yearIndex * 1460 + (day - 1) * 4,
    },
  };
}

function withAcreageReport(
  state: FarmState,
  acres = 100,
  crop = 'corn',
): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        acreageReportKey({
          yearIndex: state.clock.yearIndex,
          crop,
          filedAcres: acres,
        }),
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

function withEvent(
  state: FarmState,
  startDay: number,
  expiresDay: number,
  eventId = 'flood',
): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EV-ENH-DATE-${eventId}`,
        eventId,
        name: eventId,
        day: startDay,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        startTick: state.clock.yearIndex * 1460 + (startDay - 1) * 4,
        expiresAtTick: state.clock.yearIndex * 1460 + (expiresDay - 1) * 4 + 3,
        severity: 'high',
        affectedSystems: ['fields'],
      },
    ],
  };
}

function withPolicy(
  state: FarmState,
  policyId: string,
  patch: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    insurance: {
      policies: (state.insurance?.policies ?? []).map((policy) =>
        policy.policyId === policyId ? { ...policy, ...patch } : policy,
      ),
    },
  };
}

async function enrolled(seed: string): Promise<{
  readonly state: FarmState;
  readonly policyId: string;
}> {
  const run = await createRun({ seed });
  const policyId = `POL-${seed}`;
  const farmAcres = run.state.fields.reduce(
    (total, field) => total + Math.max(0, field.acres ?? 0),
    0,
  );
  const result = invokeInsurance(onDay(run.state, 1), 'enroll_insurance', {
    policyId,
    coverageLevel: 0.8,
    insuredAcres: farmAcres,
  });
  expect(result.code).toBe('OK');
  return { state: result.state, policyId };
}

describe('insurance policy-record date authority', () => {
  test('policy creation uses the live RMA calendar, never 15/137/200', () => {
    const policy = createInsurancePolicy({
      policyId: 'POL-LIVE',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [],
      insuredAcres: 10,
      aph: 180,
      projectedPriceCents: 460,
      subsidyPct: 0.48,
      premiumRate: 0.078,
      cropId: 'corn',
    });
    expect(policy.salesClosingDay).toBe(
      RMA_INSURANCE_DEADLINES.salesClosingDay,
    );
    expect(policy.acreageReportDay).toBe(
      RMA_INSURANCE_DEADLINES.acreageReportDay,
    );
    expect(policy.premiumDueDay).toBe(RMA_INSURANCE_DEADLINES.premiumDueDay);
    expect(policy.dec10CutoffDay).toBe(RMA_INSURANCE_DEADLINES.dec10CutoffDay);
    expect([
      policy.salesClosingDay,
      policy.acreageReportDay,
      policy.premiumDueDay,
    ]).not.toEqual([15, 137, 200]);
    // The policy stores crop-year run days, converted once from the Jan-based
    // RMA table (the run clock starts March 1).
    expect(RMA_INSURANCE_DEADLINES).toEqual({
      salesClosingDay: rmaDeadlineRunDay(RMA_DEADLINES.salesClosingDay),
      acreageReportDay: rmaDeadlineRunDay(RMA_DEADLINES.acreageReportDay),
      premiumDueDay: rmaDeadlineRunDay(RMA_DEADLINES.premiumDueDay),
      dec10CutoffDay: rmaDeadlineRunDay(RMA_DEADLINES.dec10CutoffDay),
    });
  });

  test('a policy without a Dec 10 field reports null, not the catalog date', () => {
    const policy = createInsurancePolicy({
      policyId: 'POL-NO-DEC10',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [],
      insuredAcres: 10,
      aph: 180,
      projectedPriceCents: 460,
      subsidyPct: 0.48,
      premiumRate: 0.078,
      deadlines: {
        salesClosingDay: 10,
        acreageReportDay: 20,
        premiumDueDay: 30,
      },
    });
    expect(policyDeadlineDay(policy, 'salesClosingDay')).toBe(10);
    expect(policyDeadlineDay(policy, 'acreageReportDay')).toBe(20);
    expect(policyDeadlineDay(policy, 'premiumDueDay')).toBe(30);
    expect(policyDeadlineDay(policy, 'dec10CutoffDay')).toBeNull();
  });

  test('renewal judges the policy sales-closing date, not the live constant', async () => {
    const { state, policyId } = await enrolled('date-renew');
    const renewable = onDay(
      withPolicy(state, policyId, {
        status: 'cancelled',
        salesClosingDay: 300,
      }),
      100,
    );
    expect(renewable.clock.day).toBeGreaterThan(
      RMA_INSURANCE_DEADLINES.salesClosingDay,
    );
    const renewed = invokeInsurance(renewable, 'enroll_insurance', {
      action: 'renew',
      policyId,
    });
    expect(renewed.code).toBe('OK');
  });

  test('prevented-planting cutoff reads the policy Dec 10 date', async () => {
    const { state, policyId } = await enrolled('date-pp');
    const prepared = onDay(
      withPolicy(withEvent(withAcreageReport(state), 80, 360), policyId, {
        dec10CutoffDay: 340,
      }),
      342,
    );
    // The fixture overrides the policy cutoff with run day 340; the filing day
    // is after it, so the persisted policy date (not the live constant) decides.
    expect(prepared.clock.day).toBeGreaterThan(340);
    const claimed = invokeInsurance(prepared, 'claim_prevented_planting', {
      policyId,
      eventId: 'flood',
      acres: 10,
    });
    expect(claimed.code).toBe('DEADLINE_PASSED');
    expect((claimed.data as { dec10CutoffDay?: number }).dec10CutoffDay).toBe(
      340,
    );
    expect(claimed.state.scheduled).toHaveLength(prepared.scheduled.length);
  });
});

describe('appeal and force-majeure policy copy', () => {
  test('appeal copy states what it restores and the decision applies it', () => {
    const text = insuranceAppealPolicyText();
    expect(text).toContain(String(INSURANCE_APPEAL_POLICY.windowDays));
    for (const item of INSURANCE_APPEAL_POLICY.restores) {
      expect(text).toContain(item);
    }
    for (const item of INSURANCE_APPEAL_POLICY.doesNotRestore) {
      expect(text).toContain(item);
    }
    const accepted = insuranceAppealDecision({
      deniedCents: 1_000,
      denied: true,
      lossDay: 10,
      appealDay: 10 + INSURANCE_APPEAL_POLICY.windowDays,
      evidenceComplete: true,
    });
    expect(accepted).toMatchObject({
      overturned: true,
      paidCents: 1_000,
      reason: 'accepted',
    });
    const late = insuranceAppealDecision({
      deniedCents: 1_000,
      denied: true,
      lossDay: 10,
      appealDay: 11 + INSURANCE_APPEAL_POLICY.windowDays,
      evidenceComplete: true,
    });
    expect(late).toMatchObject({
      overturned: false,
      paidCents: 0,
      reason: 'late',
    });
  });

  test('force-majeure copy lists exactly the engine event set', () => {
    const engineEvents = [
      ...new Set([...PREVENTED_PLANTING_EVENT_IDS, ...FORAGE_DISASTER_EVENTS]),
    ];
    expect(insuranceForceMajeureEventIds()).toEqual(engineEvents);
    const policy = insuranceForceMajeurePolicy();
    expect(policy.eventIds).toEqual(engineEvents);
    expect(policy.disasterAid.noticeDays).toBe(DISASTER_AID_NOTICE_DAYS);
    expect(policy.hpai).toEqual({
      classification: 'engine_event',
      states: ['indemnity', 'blocked_sale'],
    });
    const text = insuranceForceMajeurePolicyText();
    for (const eventId of engineEvents) {
      expect(text).toContain(eventId);
    }
    expect(text).toContain(`${DISASTER_AID_NOTICE_DAYS} days`);
    expect(text).toContain('HPAI');
    expect(text).toContain('blocked-sale');
  });

  test('the appeal tool publishes the engine copy', async () => {
    const { state, policyId } = await enrolled('date-appeal');
    const appeal = invokeInsurance(state, 'appeal_insurance_denial', {
      policyId,
    });
    expect(appeal.code).toBe('APPEAL_DENIED');
    const data = appeal.data as {
      appealPolicy?: string;
      appealPolicyTerms?: unknown;
    };
    expect(data.appealPolicy).toBe(insuranceAppealPolicyText());
    expect(data.appealPolicyTerms).toEqual(INSURANCE_APPEAL_POLICY);
  });

  test('the prevented-planting flow publishes the engine force-majeure copy', async () => {
    const { state, policyId } = await enrolled('date-fm');
    const claim = invokeInsurance(
      onDay(state, 10),
      'claim_prevented_planting',
      { policyId, eventId: 'tornado', acres: 1 },
    );
    expect(claim.code).toBe('UNLINKED_EVENT');
    const data = claim.data as {
      forceMajeurePolicy?: string;
      forceMajeureEventIds?: readonly string[];
    };
    expect(data.forceMajeurePolicy).toBe(insuranceForceMajeurePolicyText());
    expect(data.forceMajeureEventIds).toEqual(insuranceForceMajeureEventIds());
  });
});
