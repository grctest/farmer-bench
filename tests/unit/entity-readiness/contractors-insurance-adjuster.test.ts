/** Acceptance regressions for the insurance-adjuster entity-readiness fixes (IA-01..IA-16). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { insuranceSettlementNight } from '../../../src/farmbench/engine/finance/insurance-night.ts';
import {
  INSURANCE_CLAIM_DENIED_NOTICE_CODE,
  insuranceDenialNoticeId,
  preventedPlantingClaimKey,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import {
  nonCropSettledClaimKey,
  policyActive,
} from '../../../src/farmbench/engine/non-crop-insurance.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  acreageReportKey,
  programDocFiledKey,
} from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-insurance-adjuster]]
const SEED = 'contractors-insurance-adjuster';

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

function withDocuments(
  state: FarmState,
  proof = 'proof_of_loss:corn',
): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        acreageReportKey({
          yearIndex: state.clock.yearIndex,
          crop: 'corn',
          filedAcres: 40,
        }),
        programDocFiledKey(proof),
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
        startTick: 0,
        expiresAtTick: 400,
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

function enrollNonCrop(
  state: FarmState,
  policyId: string,
  valueCents: number,
): FarmState {
  const withAsset: FarmState = {
    ...state,
    machinery: {
      machines: [
        ...state.machinery.machines,
        {
          machineId: policyId,
          condition: 100,
          engineHours: 0,
          resaleValueCents: valueCents,
          fullConditionValueCents: valueCents,
        },
      ],
    },
  };
  const result = invoke('enroll_non_crop_policy', withAsset, {
    policyId,
    sumInsuredCents: valueCents,
    renewalDay: 365,
    deductibleCents: 0,
    carriedCents: valueCents,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

function withOpenIncident(
  state: FarmState,
  policyId: string,
  openedDay: number,
  damageWriteDownCents: number,
  incidentId = `INC-${policyId}`,
  openedYearIndex = state.clock.yearIndex,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      incidents: [
        ...(state.extendedSystems?.incidents ?? []),
        {
          id: incidentId,
          kind: 'barn_fire',
          openedYearIndex,
          openedDay,
          status: 'open',
          actions: [],
          lossPosted: false,
          assetIds: [policyId],
          damageWriteDownCents,
        },
      ],
    },
  };
}

function withDenialNotice(
  state: FarmState,
  policyId: string,
  claimId: string,
  deniedCents: number,
  day: number,
): FarmState {
  const denial = {
    policyId,
    claimId,
    deniedCents,
    lossDay: state.clock.day,
    yearIndex: state.clock.yearIndex,
    day,
    reason: 'late_notice',
  };
  return {
    ...state,
    notices: [
      ...state.notices,
      {
        id: insuranceDenialNoticeId(denial),
        day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code: INSURANCE_CLAIM_DENIED_NOTICE_CODE,
        message: denial.reason,
      },
    ],
  };
}

describe('IA-01 crop-loss notice deduplication', () => {
  test('a repeated same-day report is ALREADY_FILED and leaves one notice', async () => {
    const enrolled = withLossEvent(
      enrollCrop(withDocuments(await base()), 'POL-IA01'),
      1,
    );
    const first = invoke('report_crop_loss', enrolled, {
      policyId: 'POL-IA01',
      lossDay: 1,
      reportedDay: 1,
    });
    expect(first.code).toBe('OK');
    const second = invoke('report_crop_loss', first.state, {
      policyId: 'POL-IA01',
      lossDay: 1,
      reportedDay: 1,
    });
    expect(second.code).toBe('ALREADY_FILED');
    expect(second.state).toBe(first.state);
    expect(
      second.state.notices.filter((notice) =>
        notice.id.startsWith('NOTICE-INS-CLAIM-POL-IA01'),
      ),
    ).toHaveLength(1);
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('the invariant hub still rejects genuinely duplicate notice ids', async () => {
    const state = await base();
    const duplicate = {
      ...state,
      notices: [
        { ...state.notices[0]!, id: 'DUP-NOTICE' },
        { ...state.notices[0]!, id: 'DUP-NOTICE' },
      ],
    };
    expect(() => assertStateInvariants(duplicate)).toThrow(/duplicate notice/);
  });
});

describe('IA-02 non-crop claim identity and no-loss guard', () => {
  test('a second claim against one recorded loss is ALREADY_FILED', async () => {
    const enrolled = inYear(
      withOpenIncident(
        enrollNonCrop(await base(), 'NC-IA02', 400_000),
        'NC-IA02',
        1,
        400_000,
      ),
      0,
      4,
    );
    const first = invoke('claim_non_crop_loss', enrolled, {
      policyId: 'NC-IA02',
      incidentId: 'INC-NC-IA02',
      lossDay: 4,
      reportedDay: 4,
    });
    expect(first.code).toBe('OK');
    const cashAfterFirst = first.state.finance.cashCents;
    const paid = dataOf(first);
    const key = nonCropSettledClaimKey(
      'NC-IA02',
      String(paid['lossReference']),
      0,
    );
    expect(first.state.programsState?.funds?.[key]).toBe(1);
    const second = invoke('claim_non_crop_loss', first.state, {
      policyId: 'NC-IA02',
      incidentId: 'INC-NC-IA02',
      lossDay: 4,
      reportedDay: 4,
    });
    expect(second.code).toBe('ALREADY_FILED');
    expect(second.state.finance.cashCents).toBe(cashAfterFirst);
    expect(
      second.state.notices.filter(
        (notice) => notice.code === 'NON_CROP_CLAIM_PAID',
      ),
    ).toHaveLength(1);
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('an insured asset with no book value has no payable loss record', async () => {
    const enrolled = enrollNonCrop(await base(), 'NC-EMPTY', 100_000);
    const zeroed: FarmState = {
      ...enrolled,
      machinery: {
        machines: enrolled.machinery.machines.map((machine) =>
          machine.machineId === 'NC-EMPTY'
            ? {
                ...machine,
                resaleValueCents: 0,
                fullConditionValueCents: 0,
              }
            : machine,
        ),
      },
      extendedSystems: { ...enrolled.extendedSystems, incidents: [] },
    };
    const claim = invoke('claim_non_crop_loss', zeroed, {
      policyId: 'NC-EMPTY',
      lossDay: 1,
      reportedDay: 1,
    });
    expect(claim.code).toBe('NO_LOSS_RECORD');
    expect(claim.state.finance.cashCents).toBe(zeroed.finance.cashCents);
  });
});

describe('IA-03 prevented-planting once per event', () => {
  function withEvent(state: FarmState): FarmState {
    return {
      ...state,
      events: [
        ...state.events,
        {
          id: 'EV-PP',
          eventId: 'flood',
          name: 'Flood',
          day: 1,
          yearIndex: 0,
          phase: 'morning',
          startTick: state.clock.ticks,
          expiresAtTick: state.clock.ticks + 40,
          severity: 'high',
          affectedSystems: ['fields'],
        },
      ],
    };
  }

  test('a second claim for the same policy/event/year is ALREADY_FILED', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-IA03');
    const first = invoke('claim_prevented_planting', withEvent(enrolled), {
      policyId: 'POL-IA03',
      eventId: 'flood',
      acres: 10,
    });
    expect(first.code).toBe('OK');
    const key = preventedPlantingClaimKey('POL-IA03', 'flood', 0);
    expect(first.state.programsState?.funds?.[key]).toBe(1);
    const nextDay = inYear(first.state, 0, 2);
    const second = invoke('claim_prevented_planting', nextDay, {
      policyId: 'POL-IA03',
      eventId: 'flood',
      acres: 10,
    });
    expect(second.code).toBe('ALREADY_FILED');
    expect(second.state.scheduled).toHaveLength(first.state.scheduled.length);
  });

  test('a different qualifying event is still claimable', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-IA03B');
    const state: FarmState = {
      ...withEvent(enrolled),
      events: [
        ...withEvent(enrolled).events,
        {
          id: 'EV-PP2',
          eventId: 'drought',
          name: 'Drought',
          day: 1,
          yearIndex: 0,
          phase: 'morning',
          startTick: enrolled.clock.ticks,
          expiresAtTick: enrolled.clock.ticks + 40,
          severity: 'high',
          affectedSystems: ['fields'],
        },
      ],
    };
    const first = invoke('claim_prevented_planting', state, {
      policyId: 'POL-IA03B',
      eventId: 'flood',
      acres: 5,
    });
    expect(first.code).toBe('OK');
    const second = invoke('claim_prevented_planting', first.state, {
      policyId: 'POL-IA03B',
      eventId: 'drought',
      acres: 5,
    });
    expect(second.code).toBe('OK');
  });
});

describe('IA-13 notice dates come from the clock', () => {
  test('a backdated crop report is rejected with the expected reason', async () => {
    const enrolled = withLossEvent(
      enrollCrop(withDocuments(await base()), 'POL-IA13'),
      100,
    );
    const backdated = invoke('report_crop_loss', inYear(enrolled, 0, 200), {
      policyId: 'POL-IA13',
      lossDay: 100,
      reportedDay: 102,
    });
    expect(backdated.code).toBe('VALIDATION_ERROR');
    expect(dataOf(backdated)['reason']).toBe(
      'report date cannot precede the current day',
    );
    expect(dataOf(backdated)['ignoredArgs']).toContain('reportedDay');
  });

  test('a same-day report of a recent loss is accepted', async () => {
    const enrolled = withLossEvent(
      enrollCrop(withDocuments(await base()), 'POL-IA13B'),
      199,
    );
    const timely = invoke('report_crop_loss', inYear(enrolled, 0, 200), {
      policyId: 'POL-IA13B',
      lossDay: 199,
      reportedDay: 200,
    });
    expect(timely.code).toBe('OK');
    expect(dataOf(timely)['noticeMet']).toBe(true);
  });

  test('non-crop claims reject backdated reports', async () => {
    const enrolled = enrollNonCrop(await base(), 'NC-IA13', 200_000);
    const backdated = invoke('claim_non_crop_loss', inYear(enrolled, 0, 200), {
      policyId: 'NC-IA13',
      lossDay: 180,
      reportedDay: 182,
    });
    expect(backdated.code).toBe('VALIDATION_ERROR');
    expect(dataOf(backdated)['reason']).toBe(
      'report date cannot precede the current day',
    );
  });
});

describe('IA-14 indemnity requires planted acres', () => {
  test('an unplanted acre pays zero and raises a fraud notice', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-IA14');
    const clock = yearEndNight(enrolled);
    const cashBefore = enrolled.finance.cashCents;
    const settled = insuranceSettlementNight(
      { ...enrolled, clock },
      {
        clock,
        seed: SEED,
        inspectionProbability: 0,
      },
    );
    expect(settled.finance.cashCents).toBe(cashBefore);
    expect(
      settled.notices.some(
        (notice) =>
          notice.code === 'INSURANCE_FRAUD' && notice.id.includes('POL-IA14'),
      ),
    ).toBe(true);
    expect(settled.insurance?.policies?.[0]?.settledCents).toBe(0);
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });

  test('a planted shortfall still pays an indemnity', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-IA14B');
    const filed = invoke('report_crop_loss', withLossEvent(enrolled, 1), {
      policyId: 'POL-IA14B',
      lossDay: 1,
      reportedDay: 1,
    });
    expect(filed.code).toBe('OK');
    const planted: FarmState = {
      ...withCompliance(filed.state),
      harvestLog: [
        ...(enrolled.harvestLog ?? []),
        {
          cropId: 'corn',
          yearIndex: 0,
          day: 300,
          bushels: 0,
          acres: 40,
        },
      ],
    };
    const clock = yearEndNight(planted);
    const settled = insuranceSettlementNight(
      { ...planted, clock },
      { clock, seed: SEED, inspectionProbability: 0 },
    );
    expect(settled.finance.cashCents).toBeGreaterThan(
      planted.finance.cashCents,
    );
    expect(settled.insurance?.policies?.[0]?.settledCents).toBeGreaterThan(0);
  });
});

describe('IA-04 and IA-15 authoritative denials and appeals', () => {
  test('a blocked year-end claim emits an appealable denial notice', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-IA04');
    const filedLate = invoke(
      'report_crop_loss',
      inYear(withLossEvent(enrolled, 100), 0, 200),
      {
        policyId: 'POL-IA04',
        lossDay: 100,
        reportedDay: 200,
      },
    );
    expect(filedLate.code).toBe('CLAIM_LATE');
    const harvested: FarmState = {
      ...withCompliance(filedLate.state),
      harvestLog: [
        ...(enrolled.harvestLog ?? []),
        { cropId: 'corn', yearIndex: 0, day: 300, bushels: 0, acres: 40 },
      ],
    };
    const clock = yearEndNight(harvested);
    const settled = insuranceSettlementNight(
      { ...harvested, clock },
      { clock, seed: SEED, inspectionProbability: 0 },
    );
    const denial = settled.notices.find(
      (notice) => notice.code === INSURANCE_CLAIM_DENIED_NOTICE_CODE,
    );
    expect(denial).toBeDefined();
    expect(denial?.day).toBe(365);
    expect(noticeEnablingTool(INSURANCE_CLAIM_DENIED_NOTICE_CODE)).toBe(
      'appeal_insurance_denial',
    );
    const appealed = invoke('appeal_insurance_denial', settled, {
      policyId: 'POL-IA04',
      claimId: denial?.id ?? '',
    });
    expect(appealed.code).toBe('OK');
    expect(Number(dataOf(appealed)['paidCents'])).toBeGreaterThan(0);
  });

  test('the 60-day appeal window is anchored to the denial day', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-IA04B');
    const denied = withDenialNotice(
      enrolled,
      'POL-IA04B',
      'CLAIM-1',
      20_000,
      100,
    );
    const inWindow = invoke('appeal_insurance_denial', inYear(denied, 0, 120), {
      policyId: 'POL-IA04B',
      claimId: 'CLAIM-1',
    });
    expect(inWindow.code).toBe('OK');
    const outOfWindow = invoke(
      'appeal_insurance_denial',
      inYear(denied, 0, 170),
      { policyId: 'POL-IA04B', claimId: 'CLAIM-1' },
    );
    expect(outOfWindow.code).toBe('APPEAL_DENIED');
    expect(dataOf(outOfWindow)['reason']).toBe('late');
  });

  test('fresh evidence and non-denial records reach the other outcomes', async () => {
    const enrolled = enrollCrop(await base(), 'POL-IA15');
    const denied = withDenialNotice(
      enrolled,
      'POL-IA15',
      'CLAIM-2',
      20_000,
      100,
    );
    const insufficient = invoke(
      'appeal_insurance_denial',
      inYear(denied, 0, 120),
      { policyId: 'POL-IA15', claimId: 'CLAIM-2' },
    );
    expect(insufficient.code).toBe('APPEAL_DENIED');
    expect(dataOf(insufficient)['reason']).toBe('insufficient_evidence');

    const withEvidence = withDocuments(denied);
    const accepted = invoke(
      'appeal_insurance_denial',
      inYear(withEvidence, 0, 120),
      { policyId: 'POL-IA15', claimId: 'CLAIM-2' },
    );
    expect(accepted.code).toBe('OK');

    const noDenial = withDenialNotice(enrolled, 'POL-IA15', 'CLAIM-3', 0, 100);
    const notDenied = invoke(
      'appeal_insurance_denial',
      inYear(noDenial, 0, 120),
      { policyId: 'POL-IA15', claimId: 'CLAIM-3' },
    );
    expect(notDenied.code).toBe('APPEAL_DENIED');
    expect(dataOf(notDenied)['reason']).toBe('not_denied');
  });
});

describe('IA-05 proof-of-loss is state-checked', () => {
  test('a bare crop document does not prove a loss', async () => {
    const enrolled = enrollCrop(
      withDocuments(await base(), 'corn'),
      'POL-IA05',
    );
    const claim = invoke('report_crop_loss', withLossEvent(enrolled, 1), {
      policyId: 'POL-IA05',
      lossDay: 1,
      reportedDay: 1,
    });
    expect(claim.code).toBe('MISSING_DOCUMENT');
    const documented = enrollCrop(await base(), 'POL-IA05B');
    const accepted = invoke(
      'report_crop_loss',
      withLossEvent(withDocuments(documented, 'proof_of_loss:corn'), 1),
      { policyId: 'POL-IA05B', lossDay: 1, reportedDay: 1 },
    );
    expect(accepted.code).toBe('OK');
  });
});

describe('IA-06, IA-09 and IA-10 status disclosures', () => {
  test('status publishes the pending hold, adjuster service and RMA deadlines', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-IA06');
    const filed = invoke('report_crop_loss', withLossEvent(enrolled, 1), {
      policyId: 'POL-IA06',
      lossDay: 1,
      reportedDay: 1,
    });
    expect(filed.code).toBe('OK');
    const pending = dataOf(invoke('get_insurance_status', filed.state, {}));
    const policy = (pending['policies'] as Record<string, unknown>[])[0]!;
    expect(policy['holdActive']).toBe(true);
    expect(policy['holdCleared']).toBe(false);
    const cleared = dataOf(
      invoke('get_insurance_status', inYear(filed.state, 0, 8), {}),
    );
    expect(
      (cleared['policies'] as Record<string, unknown>[])[0]!['holdCleared'],
    ).toBe(true);
    const service = pending['adjusterService'] as Record<string, unknown>;
    expect(service['standingNeutral']).toBe(true);
    expect(service['expectedTools']).toContain('report_crop_loss');
    const deadlines = pending['rmaDeadlines'] as Record<string, unknown>;
    expect(Object.keys(deadlines)).toEqual(
      expect.arrayContaining([
        'salesClosingDay',
        'acreageReportDay',
        'premiumDueDay',
        'dec10CutoffDay',
      ]),
    );
  });
});

describe('IA-07 and IA-11 policy identity and claim year', () => {
  test('duplicate crop policy ids are refused', async () => {
    const enrolled = enrollCrop(await base(), 'POL-DUP');
    const duplicate = invoke('enroll_insurance', enrolled, {
      policyId: 'POL-DUP',
      coverageLevel: 0.8,
      insuredAcres: 10,
    });
    expect(duplicate.code).toBe('ALREADY_FILED');
    expect(duplicate.state).toBe(enrolled);
  });

  test('a caller claim year is ignored and disclosed', async () => {
    const enrolled = enrollCrop(withDocuments(await base()), 'POL-IA11');
    const filed = invoke('report_crop_loss', withLossEvent(enrolled, 1), {
      policyId: 'POL-IA11',
      lossDay: 1,
      reportedDay: 1,
      yearIndex: 1,
    });
    expect(filed.code).toBe('OK');
    expect(dataOf(filed)['ignoredArgs']).toContain('yearIndex');
    expect(filed.state.insurance?.policies?.[0]?.claimYearIndex).toBe(
      enrolled.clock.yearIndex,
    );
  });
});

describe('IA-08 provider schema aliases', () => {
  test('non-crop evidence aliases are exported to callers', () => {
    const keys = fallbackArgKeysFor('claim_non_crop_loss');
    expect(keys).toContain('incidentId');
    expect(keys).toContain('incident_id');
    expect(keys).toContain('event');
  });
});

describe('IA-12 insurance invariants', () => {
  test('a paid claim without a covered notice is rejected', async () => {
    const enrolled = enrollCrop(await base(), 'POL-IA12');
    expect(() => assertStateInvariants(enrolled)).not.toThrow();
    const corrupt: FarmState = {
      ...enrolled,
      insurance: {
        policies: enrolled.insurance!.policies.map((policy) => ({
          ...policy,
          settledYear: 0,
          settledCents: 1_000,
        })),
      },
    };
    expect(() => assertStateInvariants(corrupt)).toThrow(/covered claim/);
  });
});

describe('IA-16 renewal remains explicit across the year boundary', () => {
  test('a lapsed non-crop policy stays inactive until renewed', async () => {
    const enrolled = withOpenIncident(
      enrollNonCrop(await base(), 'NC-IA16', 300_000),
      'NC-IA16',
      1,
      300_000,
    );
    const lapsed: FarmState = {
      ...inYear(enrolled, 1, 1),
      programsState: {
        applications: [
          ...(enrolled.programsState?.applications ?? []),
          'noncrop_lapsed:NC-IA16:0',
        ],
        funds: enrolled.programsState?.funds ?? {},
      },
    };
    const denied = invoke('claim_non_crop_loss', lapsed, {
      policyId: 'NC-IA16',
      incidentId: 'INC-NC-IA16',
      lossDay: 1,
      reportedDay: 1,
    });
    expect(denied.code).toBe('CLAIM_DENIED');
    expect(dataOf(denied)['reason']).toBe(
      'policy lapsed; re-enrol before claiming',
    );
    expect(
      policyActive(365, 1, undefined, {
        yearIndex: 1,
        lapsedYearIndex: 0,
      }),
    ).toBe(false);
    const renewed = invoke('renew_non_crop_policy', denied.state, {
      policyId: 'NC-IA16',
    });
    expect(renewed.code).toBe('OK');
    const renewedState = inYear(
      withOpenIncident(
        renewed.state,
        'NC-IA16',
        1,
        300_000,
        'INC-NC-IA16-YEAR1',
        1,
      ),
      1,
      4,
    );
    const claimed = invoke('claim_non_crop_loss', renewedState, {
      policyId: 'NC-IA16',
      incidentId: 'INC-NC-IA16-YEAR1',
      lossDay: 4,
      reportedDay: 4,
    });
    expect(claimed.code).toBe('OK');
  });
});
