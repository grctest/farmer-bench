import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  certificationAudit,
  navDelta,
  type ProgramChoice,
  programChoices,
  programFinancials,
  programPlan,
  programTimeline,
  spotCheckStatus,
} from '../src/game/program-plan.ts';
import type { GameActionView } from '../src/game/types.ts';
import { money } from '../src/lib/format.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#program-plan]]
function record(
  kind: string,
  id: string,
  fields?: Record<string, string | number | boolean>,
): EntityRecordView {
  return { kind, id, ...(fields === undefined ? {} : { fields }) };
}

function choice(
  fields: Record<string, string | number | boolean>,
  overrides: Partial<ProgramChoice> = {},
): ProgramChoice {
  return {
    id: 'APP-1',
    kind: 'application',
    label: 'EQIP application',
    fields,
    ...overrides,
  };
}

function action(overrides: Partial<GameActionView> = {}): GameActionView {
  return {
    id: 'apply_program',
    verb: 'specialist',
    label: 'Apply to a program',
    description: 'Submit a program application.',
    toolName: 'apply_program',
    available: true,
    propertyKeys: ['program_id'],
    suggestedValues: {},
    targets: [],
    inputs: [],
    ...overrides,
  } as GameActionView;
}

describe('program choices', () => {
  test('keeps program-like kinds and drops the rest', () => {
    const choices = programChoices([
      record('certification', 'CERT-1', {
        status: 'active',
        premiumCents: 1200,
      }),
      record('application', 'APP-1'),
      record('field', 'F-1'),
      record('enrollment', 'ENR-1'),
      record('contract', 'CT-1'),
      record('program', 'PRG-1'),
    ]);
    expect(choices.map((entry) => entry.id)).toEqual([
      'CERT-1',
      'APP-1',
      'ENR-1',
      'CT-1',
      'PRG-1',
    ]);
    expect(choices[0]?.status).toBe('active');
    expect(choices[0]?.fields['premiumCents']).toBe(1200);
  });

  test('keeps scalar fields only', () => {
    const choices = programChoices([
      {
        kind: 'program',
        id: 'PRG-1',
        fields: {
          name: 'Cover crop',
          acres: 40,
          active: true,
          nested: { id: 'X' },
        } as never,
      },
    ]);
    expect(choices[0]?.fields).toEqual({
      name: 'Cover crop',
      acres: 40,
      active: true,
    });
  });
});

describe('program plan', () => {
  test('warns on a near deadline and stays quiet far out', () => {
    const near = programPlan({
      program: choice({ daysUntil: 5 }),
      currentDay: 10,
    });
    expect(near.warnings.join(' ')).toContain('due in 5 days');
    const far = programPlan({
      program: choice({ daysUntil: 30 }),
      currentDay: 10,
    });
    expect(far.warnings.join(' ')).not.toContain('due in');
  });

  test('computes absolute due days against the current day', () => {
    const plan = programPlan({
      program: choice({ dueDay: 20 }),
      currentDay: 12,
    });
    expect(plan.warnings.join(' ')).toContain('due in 8 days');
  });

  test('detects a stacking collision on kind and field id', () => {
    const plan = programPlan({
      program: choice({ fieldId: 'F-1', programId: 'EQIP' }),
      fieldId: 'F-1',
      records: [
        record('application', 'APP-2', { fieldId: 'F-1' }),
        record('field', 'F-1', { fieldId: 'F-1' }),
      ],
    });
    expect(plan.warnings.join(' ')).toContain('APP-2');
    expect(plan.warnings.join(' ')).toContain('stacking limits');
    expect(plan.warnings.join(' ')).toContain('F-1');
    expect(plan.warnings.join(' ')).not.toContain('another field record');
  });

  test('builds a checklist from evidence fields', () => {
    const plan = programPlan({
      program: choice({ auditRecord: 'on file', status: 'pending' }),
    });
    expect(plan.checklist).toEqual(['Audit Record']);
    expect(plan.warnings.join(' ')).not.toContain('evidence');
  });

  test('falls back to generic checklist items without evidence', () => {
    const plan = programPlan({
      program: choice({ status: 'pending' }),
    });
    expect(plan.checklist).toEqual([
      'Signed application',
      'Acreage map',
      'Practice records',
    ]);
    expect(plan.warnings.join(' ')).toContain('No supporting evidence');
  });

  test('shows the program, status, acres, fee and action lines', () => {
    const plan = programPlan({
      program: choice({ status: 'pending', feeCents: 2500 }),
      acres: 40,
      action: action(),
    });
    expect(plan.lines.map((line) => line.label)).toEqual([
      'Program',
      'Status',
      'Acres',
      'Action',
      'Fee Cents',
    ]);
    expect(plan.lines.find((line) => line.label === 'Fee Cents')?.value).toBe(
      '$25.00',
    );
  });
});

describe('program financials', () => {
  test('reports only the rows whose keys are present', () => {
    expect(programFinancials({})).toEqual([]);
    expect(programFinancials(undefined)).toEqual([]);
    const paymentOnly = programFinancials({ paymentCents: 12_500 });
    expect(paymentOnly.map((row) => row.label)).toEqual(['Payment']);
    expect(paymentOnly[0]?.value).toBe(money(12_500));
    expect(paymentOnly[0]?.cents).toBe(12_500);
    expect(paymentOnly.some((row) => row.estimate === true)).toBe(false);
  });

  test('labels AGI, limit, premium and clawback without inventing values', () => {
    const rows = programFinancials({
      adjustedGrossIncomeCents: 80_000_000,
      paymentLimitCents: 12_500_000,
      premiumCents: 900,
      clawbackCents: 400,
    });
    expect(rows.map((row) => row.label)).toEqual([
      'AGI',
      'Payment limit',
      'Premium',
      'Clawback',
    ]);
    expect(rows.find((row) => row.label === 'Clawback')?.value).toBe(
      money(400),
    );
    expect(rows.some((row) => row.label === 'Remaining')).toBe(false);
  });

  test('adds a labelled remaining estimate only when payment and limit exist', () => {
    const both = programFinancials({
      paymentCents: 4_000,
      paymentLimitCents: 10_000,
    });
    const remaining = both.find((row) => row.label === 'Remaining');
    expect(remaining?.cents).toBe(6_000);
    expect(remaining?.estimate).toBe(true);
    expect(remaining?.value).toContain('estimate');
    expect(remaining?.value).toContain(money(6_000));

    const paymentFirst = programFinancials({
      paymentLimitCents: 10_000,
      paymentCents: 4_000,
    });
    expect(paymentFirst.find((row) => row.label === 'Remaining')?.cents).toBe(
      6_000,
    );
  });

  test('does not subtract non-money or non-numeric values', () => {
    const rows = programFinancials({
      paymentCents: 4_000,
      paymentLimit: '125000',
    });
    expect(rows.some((row) => row.label === 'Remaining')).toBe(false);
  });

  test('does not subtract a payment and limit in different units', () => {
    const rows = programFinancials({ paymentCents: 4_000, paymentLimit: 10 });
    expect(rows.some((row) => row.label === 'Remaining')).toBe(false);
  });
});

describe('program timeline', () => {
  test('reads deadline, end day, spot-check and audit entries', () => {
    const entries = programTimeline(
      record('program_enrollment', 'ENR-1', {
        enrollDeadlineDay: 30,
        endDay: 365,
        spotCheckDueDay: 120,
        auditDaysUntil: 9,
        acres: 40,
      }),
    );
    expect(entries.map((entry) => entry.label)).toEqual([
      'Enroll Deadline Day',
      'End Day',
      'Spot Check Due Day',
      'Audit Days Until',
    ]);
    expect(entries[0]?.day).toBe(30);
    expect(entries[1]?.day).toBe(365);
    expect(entries[2]?.day).toBe(120);
    expect(entries[3]?.daysLeft).toBe(9);
  });

  test('attaches a consequence only when a penalty, clawback or repayment is named', () => {
    const withConsequence = programTimeline(
      record('application', 'APP-1', {
        paymentDeadlineDay: 215,
        paymentClawbackCents: 5_000,
      }),
    );
    const deadline = withConsequence.find(
      (entry) => entry.label === 'Payment Deadline Day',
    );
    expect(deadline?.consequence).toContain('Clawback');
    expect(deadline?.consequence).toContain(money(5_000));

    const unrelated = programTimeline(
      record('application', 'APP-2', {
        paymentDeadlineDay: 215,
        auditPenaltyCents: 5_000,
      }),
    );
    expect(
      unrelated.find((entry) => entry.label === 'Payment Deadline Day')
        ?.consequence,
    ).toBeUndefined();
  });

  test('returns no entries when nothing is dated', () => {
    expect(
      programTimeline(
        record('program', 'PRG-1', { status: 'active', acres: 4 }),
      ),
    ).toEqual([]);
  });
});

describe('spot check status', () => {
  test('reports each state only when present', () => {
    expect(spotCheckStatus({})).toEqual({});
    expect(spotCheckStatus({ status: 'active' })).toEqual({});
    const due = spotCheckStatus({
      spotCheckDueDay: 120,
      spotCheckDaysLeft: 12,
    });
    expect(due).toEqual({ dueDay: 120, daysLeft: 12 });
  });

  test('maps pass and fail booleans and string results', () => {
    expect(spotCheckStatus({ spotCheckPassed: true })).toEqual({
      passed: true,
    });
    expect(spotCheckStatus({ spotCheckFailed: true })).toEqual({
      failed: true,
    });
    expect(spotCheckStatus({ spotCheckPassed: false })).toEqual({
      failed: true,
    });
    expect(spotCheckStatus({ spotCheckResult: 'passed' })).toEqual({
      passed: true,
    });
    expect(spotCheckStatus({ spotCheckResult: 'failed variance 8%' })).toEqual({
      failed: true,
    });
  });

  test('keeps a note', () => {
    expect(
      spotCheckStatus({ spotCheckVariance: 8, spotCheckNote: 'over 5%' }),
    ).toEqual({ note: 'Spot Check Variance: 8', variance: 8 });
  });
});

describe('certification audit', () => {
  test('parses status, counts, premium, fee and dates', () => {
    const audit = certificationAudit(
      record('certification_application', 'CERT-1', {
        status: 'applying',
        expectedRecords: 3,
        recordCount: 1,
        premiumPct: 18,
        feeCentsPerAcre: 3_000,
        auditDueDay: 90,
        daysUntil: 20,
      }),
    );
    expect(audit.status).toBe('applying');
    expect(audit.expectedRecords).toBe(3);
    expect(audit.premiumPct).toBe(18);
    expect(audit.feeCentsPerAcre).toBe(3_000);
    expect(audit.auditDueDay).toBe(90);
    expect(audit.daysLeft).toBe(20);
  });

  test('derives completeness and missing records from reported counts only', () => {
    const partial = certificationAudit(
      record('certification', 'CERT-2', { expectedRecords: 3, recordCount: 1 }),
    );
    expect(partial.recordsComplete).toBe(false);
    expect(partial.missingRecords).toBe(2);

    const complete = certificationAudit(
      record('certification', 'CERT-3', { expectedRecords: 2, recordCount: 2 }),
    );
    expect(complete.recordsComplete).toBe(true);
    expect(complete.missingRecords).toBe(0);

    const unknown = certificationAudit(record('certification', 'CERT-4'));
    expect(unknown).toEqual({});
  });

  test('prefers a reported completeness flag', () => {
    const audit = certificationAudit(
      record('certification', 'CERT-5', {
        recordsComplete: true,
        expectedRecords: 3,
        recordCount: 0,
        missingRecords: 3,
      }),
    );
    expect(audit.recordsComplete).toBe(true);
    expect(audit.missingRecords).toBe(3);
  });
});

describe('NAV delta', () => {
  test('reports only present values', () => {
    expect(navDelta({})).toEqual({});
    expect(navDelta({ navBeforeCents: 1_000 })).toEqual({
      beforeCents: 1_000,
    });
    expect(navDelta({ navAfterCents: 1_500 })).toEqual({ afterCents: 1_500 });
  });

  test('derives the delta only when both endpoints are present', () => {
    expect(navDelta({ navBeforeCents: 1_000, navAfterCents: 1_500 })).toEqual({
      beforeCents: 1_000,
      afterCents: 1_500,
      deltaCents: 500,
    });
  });

  test('keeps an explicit delta and ignores non-NAV keys', () => {
    expect(navDelta({ navDeltaCents: -250, cashCents: 9_999 })).toEqual({
      deltaCents: -250,
    });
  });
});
