/** Regression coverage for the insurance-adjuster entity-readiness implementation fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { insuranceSettlementNight } from '../../../src/farmbench/engine/finance/insurance-night.ts';
import {
  findInsuranceClaimDenial,
  INSURANCE_ADJUSTER_SERVICE,
  INSURANCE_CLAIM_DENIED_NOTICE_CODE,
  indemnityCentsFromPolicy,
  insuranceDenialNoticeId,
  preventedPlantingDedupeKey,
  preventedPlantingDedupeKeyParts,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  acreageReportKey,
  programDocFiledKey,
} from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-insurance-adjuster]]
const SEED = 'contractors-insurance-adjuster-impl';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function inYear(state: FarmState, yearIndex: number, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      yearIndex,
      day,
      ticks: yearIndex * 1460 + (day - 1) * 4,
      phase: 'morning',
    },
  };
}

function yearEndNight(state: FarmState) {
  return clockAtTick((state.clock.yearIndex * 365 + 365 - 1) * 4 + 3);
}

function withDocuments(state: FarmState): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        ...new Set([
          ...(state.programsState?.applications ?? []),
          acreageReportKey({
            yearIndex: state.clock.yearIndex,
            crop: 'corn',
            filedAcres: 40,
          }),
          programDocFiledKey('proof_of_loss:corn'),
        ]),
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

function withCompliance(state: FarmState): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        'filed:acreage_report:137',
        'filed:insurance_sales_closing:15',
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** A qualifying natural event is the persisted evidence that dates a loss. */
function withLossEvent(state: FarmState, day: number): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EVT-LOSS-${day}`,
        eventId: 'drought',
        name: 'Drought',
        day,
        yearIndex: state.clock.yearIndex,
        phase: 'morning',
        startTick: state.clock.yearIndex * 1460,
        expiresAtTick: state.clock.yearIndex * 1460 + 400,
        severity: 'high' as const,
        affectedSystems: ['fields'],
      },
    ],
  };
}

function enrollCrop(state: FarmState, policyId: string): FarmState {
  const result = invoke('enroll_insurance', state, {
    policyId,
    coverageLevel: 0.8,
    insuredAcres: 40,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function settleYear(
  state: FarmState,
  clock: ReturnType<typeof yearEndNight>,
): FarmState {
  return insuranceSettlementNight(
    { ...state, clock },
    { clock, seed: SEED, inspectionProbability: 0 },
  );
}

describe('C-1 renewal clears prior settlement markers', () => {
  test('a year-1 claim after a paid year-0 settlement keeps invariants', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-C1');
    const filed = invoke('report_crop_loss', withLossEvent(enrolled, 1), {
      policyId: 'POL-C1',
      lossDay: 1,
      reportedDay: 1,
    });
    expect(filed.code).toBe('OK');
    const harvested: FarmState = {
      ...withCompliance(filed.state),
      harvestLog: [
        ...(filed.state.harvestLog ?? []),
        { cropId: 'corn', yearIndex: 0, day: 300, bushels: 0, acres: 40 },
      ],
    };
    const clock = yearEndNight(harvested);
    const settled = settleYear(harvested, clock);
    expect(settled.insurance?.policies?.[0]?.settledCents).toBeGreaterThan(0);

    const nextYear = inYear(settled, 1, 5);
    const renewed = invoke('enroll_insurance', nextYear, {
      action: 'renew',
      policyId: 'POL-C1',
    });
    expect(renewed.code).toBe('OK');
    expect(() => assertStateInvariants(renewed.state)).not.toThrow();

    const year1Claim = invoke(
      'report_crop_loss',
      withLossEvent(withDocuments(renewed.state), 5),
      { policyId: 'POL-C1', lossDay: 5, reportedDay: 5 },
    );
    expect(year1Claim.code).toBe('OK');
    expect(year1Claim.state.insurance?.policies?.[0]?.claimYearIndex).toBe(1);
    expect(() => assertStateInvariants(year1Claim.state)).not.toThrow();
  });

  test('a lapsed policy still refuses a year-1 claim', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-C1N');
    const lapsed = withDocuments(inYear(enrolled, 1, 5));
    const claim = invoke('report_crop_loss', lapsed, {
      policyId: 'POL-C1N',
      lossDay: 5,
      reportedDay: 5,
    });
    expect(claim.code).toBe('PRECONDITION_FAILED');
  });
});

describe('H-1 denial stays appealable across the year boundary', () => {
  test('a year-0 final-Night denial is found and paid in year 1', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-H1');
    const filedLate = invoke(
      'report_crop_loss',
      inYear(withLossEvent(enrolled, 100), 0, 200),
      {
        policyId: 'POL-H1',
        lossDay: 100,
        reportedDay: 200,
      },
    );
    expect(filedLate.code).toBe('CLAIM_LATE');
    const harvested: FarmState = {
      ...withCompliance(filedLate.state),
      harvestLog: [
        ...(filedLate.state.harvestLog ?? []),
        { cropId: 'corn', yearIndex: 0, day: 300, bushels: 0, acres: 40 },
      ],
    };
    const clock = yearEndNight(harvested);
    const settled = settleYear(harvested, clock);
    const denial = settled.notices.find(
      (notice) => notice.code === INSURANCE_CLAIM_DENIED_NOTICE_CODE,
    );
    expect(denial).toBeDefined();

    const appealed = invoke('appeal_insurance_denial', inYear(settled, 1, 5), {
      policyId: 'POL-H1',
    });
    expect(appealed.code).toBe('OK');
    expect(Number(dataOf(appealed)['paidCents'])).toBeGreaterThan(0);
    expect(dataOf(appealed)['denialYearIndex']).toBe(0);

    const late = invoke('appeal_insurance_denial', inYear(settled, 1, 100), {
      policyId: 'POL-H1',
    });
    expect(late.code).toBe('APPEAL_DENIED');
    expect(dataOf(late)['reason']).toBe('late');
  });

  test('a policy with no denial still reports no_denial', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-H1N');
    const result = invoke('appeal_insurance_denial', enrolled, {
      policyId: 'POL-H1N',
    });
    expect(result.code).toBe('APPEAL_DENIED');
    expect(dataOf(result)['reason']).toBe('no_denial');
  });
});

describe('H-2 notice clock is pinned to state-dated losses', () => {
  test('a qualifying event dates the loss and a stale report is late', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-H2');
    const withEvent: FarmState = {
      ...enrolled,
      events: [
        ...(enrolled.events ?? []),
        {
          id: 'EV-H2',
          eventId: 'hail',
          name: 'Hailstorm',
          day: 100,
          yearIndex: 0,
          phase: 'morning',
          startTick: 0,
          expiresAtTick: 100_000,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        },
      ],
    };
    const stale = invoke('report_crop_loss', inYear(withEvent, 0, 110), {
      policyId: 'POL-H2',
      reportedDay: 110,
    });
    expect(stale.code).toBe('CLAIM_LATE');
    expect(dataOf(stale)['lossDay']).toBe(100);

    const timely = invoke('report_crop_loss', inYear(withEvent, 0, 102), {
      policyId: 'POL-H2',
      lossDay: 100,
      reportedDay: 102,
    });
    expect(timely.code).toBe('OK');
  });

  test('an unevidenced report is a NO_LOSS_RECORD refusal', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-H2N');
    const result = invoke('report_crop_loss', inYear(enrolled, 0, 50), {
      policyId: 'POL-H2N',
      reportedDay: 50,
    });
    expect(result.code).toBe('NO_LOSS_RECORD');
    expect(String(dataOf(result)['reason'])).toContain('harvest record');
    expect(dataOf(result)['enablingTool']).toBe('harvest_field');
  });
});

describe('H-3 indemnity measures the insured unit', () => {
  test('an uninsured field no longer changes the insured indemnity', async () => {
    const baseState = await base();
    const template = baseState.fields[0];
    if (template === undefined) throw new Error('missing field');
    const twoFields: FarmState = {
      ...baseState,
      fields: [
        { ...template, id: 'F-INS', acres: 100 },
        { ...template, id: 'F-UNINS', acres: 100 },
      ],
    };
    const enrolled = invoke('enroll_insurance', twoFields, {
      policyId: 'POL-H3',
      coverageLevel: 0.8,
      insuredAcres: 100,
      fields: ['F-INS'],
    });
    expect(enrolled.code).toBe('OK');
    const policy = enrolled.state.insurance?.policies?.[0];
    if (policy === undefined) throw new Error('missing policy');
    expect(policy.fields).toEqual(['F-INS']);
    const summary = (fieldId: string, bushels: number, acres: number) => ({
      fieldId,
      cropId: 'corn',
      yearIndex: 0,
      day: 300,
      acres,
      bushels,
      quantity: bushels,
      unit: 'bu',
      moisturePct: null,
      grade: null,
      revenueCents: 0,
      costCents: 0,
      netCents: 0,
      completions: 1,
      lastOrderId: 'ORD-H3',
    });
    const withSummaries: FarmState = {
      ...enrolled.state,
      harvestSummaries: [
        summary('F-INS', 20_000, 100),
        summary('F-UNINS', 0, 100),
      ],
    };
    expect(indemnityCentsFromPolicy(withSummaries, policy)).toBe(0);
    const farmWidePolicy = { ...policy, fields: [] };
    expect(
      indemnityCentsFromPolicy(withSummaries, farmWidePolicy),
    ).toBeGreaterThan(0);
    const shortfall: FarmState = {
      ...enrolled.state,
      harvestSummaries: [summary('F-INS', 0, 100)],
    };
    expect(indemnityCentsFromPolicy(shortfall, policy)).toBeGreaterThan(0);
  });
});

describe('M-1 and M-2 provider schema boundaries', () => {
  test('enroll_insurance accepts documented cancel and renew calls', () => {
    const enroll = findTool('enroll_insurance');
    if (enroll === undefined) throw new Error('missing tool');
    expect(
      validateToolArgs(enroll, { action: 'cancel', policyId: 'POL-1' }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(enroll, { action: 'renew', policyId: 'POL-1' }).ok,
    ).toBe(true);
    expect(validateToolArgs(enroll, { insuredAcres: 20 }).ok).toBe(true);
  });

  test('get_non_crop_insurance accepts a policy id and quotes it', async () => {
    const tool = findTool('get_non_crop_insurance');
    if (tool === undefined) throw new Error('missing tool');
    expect(validateToolArgs(tool, { policyId: 'BIN-1', lossDay: 100 }).ok).toBe(
      true,
    );
    const props = Object.keys(
      (tool.inputSchema?.['properties'] ?? {}) as Record<string, unknown>,
    );
    expect(props.includes('policyId') || props.includes('policy_id')).toBe(
      true,
    );
    const baseState = await base();
    const withAsset: FarmState = {
      ...baseState,
      machinery: {
        machines: [
          ...baseState.machinery.machines,
          {
            machineId: 'BIN-1',
            condition: 100,
            engineHours: 0,
            resaleValueCents: 200_000,
            fullConditionValueCents: 200_000,
          },
        ],
      },
    };
    const enrolled = invoke('enroll_non_crop_policy', withAsset, {
      policyId: 'BIN-1',
      sumInsuredCents: 200_000,
      renewalDay: 365,
      deductibleCents: 0,
      carriedCents: 200_000,
    });
    expect(enrolled.code).toBe('OK');
    const quote = invoke('get_non_crop_insurance', enrolled.state, {
      policyId: 'BIN-1',
    });
    expect(quote.code).toBe('NO_LOSS_RECORD');
  });
});

describe('M-3 prevented-planting identity preserves hyphenated ids', () => {
  test('a hyphenated policy id round-trips through the dedupe key', () => {
    const itemId = `PP-${encodeURIComponent('POL-IA04')}-hail-0-3`;
    const dedupeKey = preventedPlantingDedupeKey(itemId);
    expect(dedupeKey).toBe('POL-IA04-hail-0');
    expect(preventedPlantingDedupeKeyParts(dedupeKey ?? '')).toEqual({
      policyId: 'POL-IA04',
      eventId: 'hail',
      yearIndex: 0,
    });
  });
});

describe('M-4 zero-denial and missing-evidence outcomes are reachable', () => {
  test('a zero-indemnity settlement records a denial appealable as not_denied', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-M4');
    const filed = invoke('report_crop_loss', withLossEvent(enrolled, 1), {
      policyId: 'POL-M4',
      lossDay: 1,
      reportedDay: 1,
    });
    expect(filed.code).toBe('OK');
    const harvested: FarmState = {
      ...withCompliance(filed.state),
      harvestLog: [
        ...(filed.state.harvestLog ?? []),
        { cropId: 'corn', yearIndex: 0, day: 300, bushels: 8_000, acres: 40 },
      ],
    };
    const clock = yearEndNight(harvested);
    const settled = settleYear(harvested, clock);
    expect(
      settled.notices.some(
        (notice) => notice.code === INSURANCE_CLAIM_DENIED_NOTICE_CODE,
      ),
    ).toBe(true);
    const appealed = invoke('appeal_insurance_denial', inYear(settled, 1, 5), {
      policyId: 'POL-M4',
    });
    expect(appealed.code).toBe('APPEAL_DENIED');
    expect(dataOf(appealed)['reason']).toBe('not_denied');
  });

  test('a denial with no claim documents returns insufficient_evidence', async () => {
    const enrolled = enrollCrop(await base(), 'POL-M4E');
    const denial = {
      policyId: 'POL-M4E',
      claimId: 'CLAIM-M4E',
      deniedCents: 20_000,
      lossDay: 100,
      yearIndex: 0,
      day: 100,
      reason: 'late_notice',
    };
    const state: FarmState = {
      ...enrolled,
      notices: [
        ...enrolled.notices,
        {
          id: insuranceDenialNoticeId(denial),
          day: 100,
          yearIndex: 0,
          phase: 'morning',
          code: INSURANCE_CLAIM_DENIED_NOTICE_CODE,
          message: denial.reason,
        },
      ],
    };
    const appealed = invoke('appeal_insurance_denial', inYear(state, 0, 110), {
      policyId: 'POL-M4E',
    });
    expect(appealed.code).toBe('APPEAL_DENIED');
    expect(dataOf(appealed)['reason']).toBe('insufficient_evidence');
  });
});

describe('M-5 claim windows surface in observation deadlines and alerts', () => {
  test('an unclaimed event loss surfaces a notice deadline and alert', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-M5');
    const state = inYear(
      {
        ...enrolled,
        events: [
          ...(enrolled.events ?? []),
          {
            id: 'EV-M5',
            eventId: 'hail',
            name: 'Hailstorm',
            day: 100,
            yearIndex: 0,
            phase: 'morning',
            startTick: 0,
            expiresAtTick: 100_000,
            severity: 'medium',
            affectedSystems: ['agronomy'],
          },
        ],
      },
      0,
      101,
    );
    const observation = buildObservation(state);
    const deadline = observation.deadlines.find(
      (entry) => entry.id === 'insurance:POL-M5:claim_notice',
    );
    expect(deadline).toBeDefined();
    expect(deadline?.dueDay).toBe(103);
    expect(deadline?.enablingTool).toBe('report_crop_loss');
    expect(
      observation.alerts.some(
        (alert) => alert.id === 'insurance:POL-M5:claim_notice',
      ),
    ).toBe(true);
  });

  test('after filing, the hold deadline shows until it clears', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-M5H');
    const filed = invoke(
      'report_crop_loss',
      inYear(withLossEvent(enrolled, 100), 0, 101),
      {
        policyId: 'POL-M5H',
        lossDay: 100,
        reportedDay: 101,
      },
    );
    expect(filed.code).toBe('OK');
    const held = buildObservation(filed.state);
    const holdDeadline = held.deadlines.find(
      (entry) => entry.id === 'insurance:POL-M5H:claim_hold',
    );
    expect(holdDeadline?.dueDay).toBe(108);
    expect(
      held.alerts.some((alert) => alert.id === 'insurance:POL-M5H:claim_hold'),
    ).toBe(true);
    const cleared = buildObservation(inYear(filed.state, 0, 108));
    expect(
      cleared.deadlines.some(
        (entry) => entry.id === 'insurance:POL-M5H:claim_hold',
      ),
    ).toBe(false);
    expect(
      cleared.alerts.some(
        (alert) => alert.id === 'insurance:POL-M5H:claim_hold',
      ),
    ).toBe(false);
  });
});

describe('L-4 published RMA calendar is visible beside run days', () => {
  test('status publishes both run-day and Jan-based deadlines', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-L4');
    const result = invoke('get_insurance_status', enrolled, {});
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['rmaDeadlines']).toBeDefined();
    expect(data['rmaDeadlinesPublished']).toEqual({
      salesClosingDay: 74,
      acreageReportDay: 196,
      premiumDueDay: 227,
      dec10CutoffDay: 344,
    });
    const observation = buildObservation(inYear(enrolled, 0, 260));
    const cutoff = observation.deadlines.find(
      (entry) => entry.id === 'insurance:rma:dec10_cutoff',
    );
    expect(cutoff?.publishedDayOfYear).toBe(344);
  });
});

describe('L-5 recovery-cap block is discoverable and appealable', () => {
  test('a recovery-cap block records a denial with the policy id', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-L5');
    const filed = invoke('report_crop_loss', withLossEvent(enrolled, 1), {
      policyId: 'POL-L5',
      lossDay: 1,
      reportedDay: 1,
    });
    expect(filed.code).toBe('OK');
    const flooded: FarmState = {
      ...withCompliance(filed.state),
      harvestLog: [
        ...(filed.state.harvestLog ?? []),
        { cropId: 'corn', yearIndex: 0, day: 300, bushels: 0, acres: 40 },
      ],
      events: [
        {
          id: 'EV-L5',
          eventId: 'flood',
          name: 'Flash flood',
          day: 1,
          yearIndex: 0,
          phase: 'morning',
          startTick: 0,
          expiresAtTick: 100_000,
          severity: 'high',
          affectedSystems: ['agronomy'],
        },
      ],
      programsState: {
        applications: filed.state.programsState?.applications ?? [],
        funds: {
          ...(filed.state.programsState?.funds ?? {}),
          'disaster_recovery:flood:farm:0': 1_000_000_000,
        },
      },
    };
    const clock = yearEndNight(flooded);
    const settled = settleYear(flooded, clock);
    const blocked = settled.notices.find(
      (notice) =>
        notice.code === 'INSURANCE_CLAIM_BLOCKED' &&
        notice.id.includes('POL-L5'),
    );
    expect(blocked).toBeDefined();
    const denial = findInsuranceClaimDenial(settled, { policyId: 'POL-L5' });
    expect(denial).not.toBeNull();
    expect(denial?.deniedCents).toBeGreaterThan(0);
  });
});

describe('L-6 adjuster discovery names the full tool surface', () => {
  test('expectedTools covers crop and non-crop tools', () => {
    for (const name of [
      'get_non_crop_insurance',
      'enroll_non_crop_policy',
      'renew_non_crop_policy',
      'claim_non_crop_loss',
      'inspect_non_crop_policy',
    ]) {
      expect(INSURANCE_ADJUSTER_SERVICE.expectedTools).toContain(name);
      expect(findTool(name)).toBeDefined();
    }
  });
});
