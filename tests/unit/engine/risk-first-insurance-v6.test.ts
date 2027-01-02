/** Regression tests for agent-readiness v6 findings F-RF-01..F-RF-10. */
import { describe, expect, test } from 'bun:test';
import {
  FSA_CALIBRATED_RULES,
  fsaElectionDeadlineFor,
  fsaSignupOpen,
} from '../../../src/farmbench/engine/calibrated-finance.ts';
import { complianceFiledDay } from '../../../src/farmbench/engine/compliance.ts';
import {
  advanceIncidentsNight,
  type INCIDENT_PLAYBOOKS,
  openIncident,
} from '../../../src/farmbench/engine/emergency-response.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { insuranceSettlementNight } from '../../../src/farmbench/engine/finance/insurance-night.ts';
import { upcomingObligationItems } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import {
  coverageVoidForFilings,
  PREVENTED_PLANTING_KIND,
  preventedPlantingEncumbranceAcresForCrop,
  preventedPlantingFieldKey,
  rmaInsurancePremiumCents,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { toolStatusForCode } from '../../../src/farmbench/tools/registry-types.ts';
import { canonicalToolCode } from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-engine#Engine unit tests#risk-first-insurance-v6]]
function invoke(state: FarmState, name: string, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, undefined);
}

function atDay(
  state: FarmState,
  day: number,
  yearIndex = state.clock.yearIndex,
) {
  const clock = { ...state.clock, yearIndex, day };
  return { ...state, clock };
}

function nightCtx(state: FarmState, day: number) {
  const clock = {
    ...state.clock,
    day,
    phase: 'night' as const,
    ticks: state.clock.yearIndex * 1460 + (day - 1) * 4 + 3,
  };
  return {
    clock,
    seed: 'rf-v6',
    inspectionProbability: 0.1,
  };
}

function withStand(
  state: FarmState,
  cropId = 'corn',
  fieldId = 'F-001',
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === fieldId
        ? {
            ...field,
            cropStand: {
              cropId,
              plantingYear: state.clock.yearIndex,
              plantingDay: state.clock.day,
            } as never,
          }
        : field,
    ),
  };
}

function withClaimDocs(state: FarmState, crop = 'corn') {
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        `acreage_report:${state.clock.yearIndex}:${crop}:40`,
        `program_doc:proof_of_loss:${crop}`,
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

async function enrolled(seed: string, policyId = 'POL-RF', acres = 40) {
  const run = await createRun({ seed });
  const state = atDay(run.state, 1);
  const result = invoke(state, 'enroll_insurance', {
    policyId,
    coverageLevel: 0.8,
    unitStructure: 'basic',
    fields: [],
    insuredAcres: acres,
  });
  expect(result.code).toBe('OK');
  return { state: result.state as FarmState, result };
}

function withFieldEvent(state: FarmState, eventId = 'flood'): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EVT-${eventId}`,
        eventId,
        name: eventId,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        startTick: state.clock.ticks,
        expiresAtTick: state.clock.ticks + 400,
        severity: 'high' as const,
        affectedSystems: ['fields'],
      },
    ],
  };
}

function withSecondField(state: FarmState): FarmState {
  const first = state.fields[0];
  if (first === undefined) throw new Error('missing field');
  return {
    ...state,
    fields: [...state.fields, { ...first, id: 'F-002' }],
  };
}

describe('F-RF-01 denial appeal reachable inside the season', () => {
  test('a late crop claim is denied once the adjuster hold clears and can be appealed', async () => {
    const base = await enrolled('rf-01-positive');
    const state = withFieldEvent(atDay(withClaimDocs(base.state), 190));
    const reported = invoke(atDay(state, 200), 'report_crop_loss', {
      policyId: 'POL-RF',
      lossDay: 190,
      reportedDay: 200,
    });
    expect(reported.code).toBe('CLAIM_LATE');
    const policyBefore = reported.state.insurance?.policies[0];
    expect(policyBefore?.adjusterHoldUntilDay).toBe(207);

    const adjudicated = insuranceSettlementNight(
      atDay(reported.state, 208),
      nightCtx(reported.state, 208),
    );
    const policyAfter = adjudicated.insurance?.policies[0];
    expect(policyAfter?.settledYear).toBe(0);
    expect(policyAfter?.settledCents).toBe(0);
    const denialNotice = adjudicated.notices.find(
      (notice) => notice.code === 'INSURANCE_CLAIM_DENIED',
    );
    expect(denialNotice).toBeDefined();
    expect(
      adjudicated.notices.some(
        (notice) => notice.code === 'INSURANCE_CLAIM_BLOCKED',
      ),
    ).toBe(true);

    const cashBefore = accountBalanceCents(adjudicated.ledger, 'cash');
    const incomeBefore = accountBalanceCents(
      adjudicated.ledger,
      'other_income',
    );
    const appealed = invoke(
      atDay(adjudicated, 210),
      'appeal_insurance_denial',
      {
        policyId: 'POL-RF',
      },
    );
    expect(appealed.code).toBe('OK');
    expect((appealed.data as { paidCents?: number }).paidCents).toBeGreaterThan(
      0,
    );
    expect(accountBalanceCents(appealed.state.ledger, 'cash')).toBeGreaterThan(
      cashBefore,
    );
    expect(
      accountBalanceCents(appealed.state.ledger, 'other_income'),
    ).toBeGreaterThan(incomeBefore);

    // Day-365 settlement must not pay the same crop-year claim again.
    const cashAfterAppeal = accountBalanceCents(appealed.state.ledger, 'cash');
    const yearEnd = insuranceSettlementNight(
      atDay(appealed.state, 365),
      nightCtx(appealed.state, 365),
    );
    expect(accountBalanceCents(yearEnd.ledger, 'cash')).toBe(cashAfterAppeal);

    // A second appeal after the grant is refused with no posting.
    const second = invoke(
      atDay(appealed.state, 211),
      'appeal_insurance_denial',
      {
        policyId: 'POL-RF',
      },
    );
    expect(second.code).toBe('APPEAL_DENIED');
    expect((second.data as { reason?: string }).reason).toBe(
      'already_appealed',
    );
    expect(accountBalanceCents(second.state.ledger, 'cash')).toBe(
      cashAfterAppeal,
    );
  });

  test('an appeal after the 60-day window is refused as late with no posting', async () => {
    const base = await enrolled('rf-01-negative');
    const state = withFieldEvent(atDay(withClaimDocs(base.state), 190));
    const reported = invoke(atDay(state, 200), 'report_crop_loss', {
      policyId: 'POL-RF',
      lossDay: 190,
      reportedDay: 200,
    });
    const adjudicated = insuranceSettlementNight(
      atDay(reported.state, 208),
      nightCtx(reported.state, 208),
    );
    const cashBefore = accountBalanceCents(adjudicated.ledger, 'cash');
    const late = invoke(atDay(adjudicated, 269), 'appeal_insurance_denial', {
      policyId: 'POL-RF',
    });
    expect(late.code).toBe('APPEAL_DENIED');
    expect((late.data as { reason?: string }).reason).toBe('late');
    expect(accountBalanceCents(late.state.ledger, 'cash')).toBe(cashBefore);
  });
});

describe('F-RF-02 payable wall matches the billed producer premium', () => {
  test('upcoming obligation is the exact premium debited at Night', async () => {
    const base = await enrolled('rf-02');
    const policy = base.state.insurance?.policies[0];
    if (policy === undefined) throw new Error('missing policy');
    const expected = rmaInsurancePremiumCents('corn', 80, 40);
    expect(policy.premiumCents).toBe(expected);

    const wall = upcomingObligationItems(atDay(base.state, 100), 100);
    const premiumRow = wall.items.find(
      (item) => item.id === `crop-premium-${policy.policyId}`,
    );
    expect(premiumRow?.amountCents).toBe(expected);

    const clock = {
      ...base.state.clock,
      day: policy.premiumDueDay,
      phase: 'night' as const,
      ticks:
        base.state.clock.yearIndex * 1460 + (policy.premiumDueDay - 1) * 4 + 3,
    };
    const billed = createFinanceSystem().run(
      { ...base.state, clock },
      { completedClock: clock, seed: 'rf-02' },
    );
    expect(accountBalanceCents(billed.ledger, 'insurance')).toBe(expected);
  });
});

describe('F-RF-03 proof-of-loss syntax is single-sourced', () => {
  test('close_program_documents rejects the underscore form', async () => {
    const run = await createRun({ seed: 'rf-03-negative' });
    const state = withClaimDocs(withFieldEvent(run.state));
    const result = invoke(atDay(state, 120), 'close_program_documents', {
      requiredDocuments: ['proof_of_loss_corn'],
      documents: ['proof_of_loss_corn'],
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as { acceptedFormat?: string }).acceptedFormat).toBe(
      'proof_of_loss:<crop>',
    );
  });

  test('canonical proof of loss unlocks report_crop_loss', async () => {
    const base = await enrolled('rf-03-positive');
    const state = withFieldEvent(atDay(withClaimDocs(base.state), 120));
    const closed = invoke(state, 'close_program_documents', {
      requiredDocuments: ['proof_of_loss:corn'],
      documents: ['proof_of_loss:corn'],
    });
    expect(closed.code).toBe('OK');
    const reported = invoke(atDay(closed.state, 121), 'report_crop_loss', {
      policyId: 'POL-RF',
      lossDay: 120,
      reportedDay: 121,
    });
    expect(['OK', 'INSURANCE_CLAIM_FILED']).toContain(reported.code);
  });
});

describe('F-RF-04 prevented planting is field-scoped', () => {
  async function preventedState(seed: string) {
    const run = await createRun({ seed });
    const twoFields = withSecondField(run.state);
    const enrollState = atDay(twoFields, 1);
    const enrolledResult = invoke(enrollState, 'enroll_insurance', {
      policyId: 'POL-PP',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [],
      insuredAcres: 80,
    });
    expect(enrolledResult.code).toBe('OK');
    const withReport = {
      ...enrolledResult.state,
      fields: withStand(atDay(enrolledResult.state, 40), 'corn', 'F-001')
        .fields,
      programsState: {
        applications: [
          ...(enrolledResult.state.programsState?.applications ?? []),
          'acreage_report:0:corn:80',
        ],
        funds: enrolledResult.state.programsState?.funds ?? {},
      },
    };
    return withFieldEvent(atDay(withReport, 40), 'flood');
  }

  test('claim on an unplanted field succeeds and encumbers only that field', async () => {
    const state = await preventedState('rf-04-positive');
    const claimed = invoke(state, 'claim_prevented_planting', {
      policyId: 'POL-PP',
      eventId: 'flood',
      fieldIds: ['F-002'],
      acres: 20,
    });
    expect(claimed.code).toBe('OK');
    const funds = claimed.state.programsState?.funds ?? {};
    expect(funds[preventedPlantingFieldKey('corn', 0, 'F-002')]).toBe(20);
    expect(
      funds[preventedPlantingFieldKey('corn', 0, 'F-001')],
    ).toBeUndefined();
    expect(
      preventedPlantingEncumbranceAcresForCrop(
        claimed.state,
        'corn',
        0,
        'F-002',
      ),
    ).toBeGreaterThan(0);
    expect(
      preventedPlantingEncumbranceAcresForCrop(
        claimed.state,
        'corn',
        0,
        'F-001',
      ),
    ).toBe(0);
    expect(
      claimed.state.scheduled.some(
        (item) =>
          item.kind === PREVENTED_PLANTING_KIND &&
          item.fieldIds?.[0] === 'F-002',
      ),
    ).toBe(true);
  });

  test('claim on a field with a current-year corn stand is refused', async () => {
    const state = await preventedState('rf-04-negative');
    const claimed = invoke(state, 'claim_prevented_planting', {
      policyId: 'POL-PP',
      eventId: 'flood',
      fieldIds: ['F-001'],
      acres: 20,
    });
    expect(claimed.code).toBe('INVALID_ACRES');
    expect((claimed.data as { reason?: string }).reason).toBe(
      'crop stand already present',
    );
    expect(claimed.state.scheduled).toEqual(state.scheduled);
  });
});

describe('F-RF-06 FSA signup window uses the run-day calendar', () => {
  test('Sep 16 - Dec 11 maps to run days 200 - 286', () => {
    expect(FSA_CALIBRATED_RULES.signupStartDay).toBe(200);
    expect(FSA_CALIBRATED_RULES.signupEndDay).toBe(286);
    expect(fsaSignupOpen(200)).toBe(true);
    expect(fsaSignupOpen(286)).toBe(true);
    expect(fsaSignupOpen(199)).toBe(false);
    expect(fsaSignupOpen(287)).toBe(false);
    expect(fsaElectionDeadlineFor(205)).toBe(286);
  });

  test('apply_grant accepts an ARC/PLC election in the run-day window', async () => {
    const run = await createRun({ seed: 'rf-06' });
    const state = {
      ...run.state,
      programs: {
        ...run.state.programs,
        baseAcres: { ...run.state.programs.baseAcres, corn: 40 },
      },
    };
    const accepted = invoke(atDay(state, 205), 'apply_grant', {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn', filedAcres: 40 },
    });
    expect(accepted.code).toBe('OK');
  });
});

describe('F-RF-07 extended disaster prerequisites require live cover', () => {
  test('a cancelled policy is not treated as insurance cover', async () => {
    const base = await enrolled('rf-07');
    const cancelled = invoke(base.state, 'enroll_insurance', {
      action: 'cancel',
      policyId: 'POL-RF',
    });
    expect(cancelled.code).toBe('OK');
    const state = {
      ...cancelled.state,
      programsState: {
        applications: [
          ...(cancelled.state.programsState?.applications ?? []),
          'acreage_report:0:corn:40',
        ],
        funds: cancelled.state.programsState?.funds ?? {},
      },
    };
    const denied = invoke(atDay(state, 100), 'apply_grant', {
      programId: 'livestock_indemnity',
      acres: 10,
      filedDocuments: ['livestock_inventory', 'loss_evidence'],
    });
    expect(denied.code).toBe('DISASTER_PREREQUISITE_MISSING');
    expect((denied.data as { enablingTool?: string }).enablingTool).toBe(
      'enroll_insurance',
    );
  });
});

describe('F-RF-08 late claim is a recorded informational outcome', () => {
  test('CLAIM_LATE maps to an ok status and discloses the recorded claim', async () => {
    const base = await enrolled('rf-08');
    const state = withFieldEvent(atDay(withClaimDocs(base.state), 190));
    const reported = invoke(atDay(state, 200), 'report_crop_loss', {
      policyId: 'POL-RF',
      lossDay: 190,
      reportedDay: 200,
    });
    expect(reported.code).toBe('CLAIM_LATE');
    expect(toolStatusForCode(canonicalToolCode(reported.code))).toBe('ok');
    expect(
      (reported.data as { noticeMet?: boolean; readiness?: string }).noticeMet,
    ).toBe(false);
    expect((reported.data as { readiness?: string }).readiness).toBe(
      'late_notice',
    );
  });
});

describe('F-RF-09 incident loss key names the missed deadline day', () => {
  test('the first overdue Night charges the current absolute day once', async () => {
    const run = await createRun({ seed: 'rf-09' });
    const opened = openIncident(
      atDay(run.state, 10),
      'barn_fire',
      atDay(run.state, 10).clock,
      'rf-09',
    );
    if (!opened.ok) throw new Error('open failed');
    const overdue = atDay(opened.state, 12);
    const first = advanceIncidentsNight(overdue, overdue.clock);
    const incident = first.extendedSystems?.incidents?.[0];
    expect(incident?.lossCount).toBe(1);
    expect(incident?.lossDeadlineKeys?.[0]).toBe(
      `${'barn_fire' as keyof typeof INCIDENT_PLAYBOOKS}:${12}`,
    );
    const replay = advanceIncidentsNight(first, first.clock);
    expect(replay.extendedSystems?.incidents?.[0]?.lossCount).toBe(1);
  });
});

describe('F-RF-10 compliance filing days are year-scoped', () => {
  test('a year-0 sales-closing marker does not satisfy year 1', () => {
    expect(
      complianceFiledDay(
        ['filed:insurance_sales_closing:10'],
        'insurance_sales_closing',
        1,
      ),
    ).toBeNull();
    expect(
      coverageVoidForFilings(['filed:insurance_sales_closing:10'], 1).reasons,
    ).toContain('insurance_sales_closing');
    expect(
      complianceFiledDay(
        ['filed:insurance_sales_closing:1:10'],
        'insurance_sales_closing',
        1,
      ),
    ).toBe(10);
  });

  test('enrollment stamps a year-scoped sales-closing marker for each year', async () => {
    const run = await createRun({ seed: 'rf-10' });
    const yearOne = atDay(run.state, 1, 1);
    const result = invoke(yearOne, 'enroll_insurance', {
      policyId: 'POL-Y1',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [],
      insuredAcres: 40,
    });
    expect(result.code).toBe('OK');
    const apps = result.state.programsState?.applications ?? [];
    expect(apps).toContain('filed:insurance_sales_closing:1:1');
    expect(complianceFiledDay(apps, 'insurance_sales_closing', 1)).toBe(1);
  });
});
