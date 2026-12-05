/** Tax and compliance Night wiring: depreciation/expensing, sweeper, force majeure. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  complianceAppliedDay,
  complianceFiledDay,
  complianceMissingKey,
  compliancePenalizedKey,
} from '../../../src/farmbench/engine/compliance.ts';
import {
  COMPLIANCE_FILING_REQUIREMENTS,
  evaluateComplianceFiling,
} from '../../../src/farmbench/engine/compliance-system.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import { LABOUR_FILING_REQUIREMENTS } from '../../../src/farmbench/engine/labour-compliance.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { financeToolEntries } from '../../../src/farmbench/tools/registry/finance.ts';
import {
  depreciationExpenseCents,
  expensingDeductionCents,
  underpaymentPenalty,
} from '../../../src/farmbench/engine/tax.ts';
import { complianceToolEntries } from '../../../src/farmbench/tools/registry/compliance.ts';

/** Runs one finance Night against a crafted clock. */
function nightTick(state: FarmState, day: number, yearIndex = 0): FarmState {
  const clock = {
    ...state.clock,
    day,
    phase: 'night' as const,
    yearIndex,
    ticks: yearIndex * 1460 + (day - 1) * 4 + 3,
  };
  return createFinanceSystem().run(
    { ...state, clock },
    { completedClock: clock, seed: 'tax-compliance-harness' },
  );
}

/** Files the newer applicator obligation so these tests keep their original fine totals. */
function withFiledLabourObligations(
  state: FarmState,
  yearIndex = 0,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      labourCompliance: {
        ppe: state.extendedSystems?.labourCompliance?.ppe ?? [],
        filings: LABOUR_FILING_REQUIREMENTS.filter(
          (requirement) => requirement.id === 'pesticide_applicator_filing',
        ).map((requirement) => ({
          id: `LABOUR-FILED-${requirement.id}`,
          filingId: requirement.id,
          yearIndex,
          filedDay: 1,
          lateDays: 0,
          penaltyCents: 0,
          penalizedYears: [],
        })),
      },
    },
  };
}

/** Invokes a compliance tool by name. */
function invokeCompliance(state: FarmState, name: string, args: unknown) {
  const entry = complianceToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing compliance tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

// @lat: [[unit-engine#Engine unit tests#tax maths helpers]]
describe('tax maths helpers', () => {
  test('depreciation and expensing feed the filed deductions', () => {
    expect(depreciationExpenseCents(120_000, 10)).toBe(12_000);
    expect(expensingDeductionCents(50_000, 30_000)).toBe(30_000);
    expect(underpaymentPenalty(100_000, 60_000, 500)).toBe(2_000);
  });
});

// @lat: [[unit-engine#Engine unit tests#file_report per requirement id]]
describe('file_report per requirement id', () => {
  test('records the filed day and previews the evaluation', async () => {
    const run = await createRun({ seed: 'file-report-acreage' });
    const state = { ...run.state, clock: { ...run.state.clock, day: 140 } };
    const filed = invokeCompliance(state, 'file_report', {
      report_type: 'acreage_report',
    });
    expect(filed.code).toBe('OK');
    const data = filed.data as Record<string, unknown>;
    expect(data['filingId']).toBe('acreage_report');
    expect(data['dueDay']).toBe(137);
    expect(
      (filed.state.programsState?.applications ?? []).includes(
        'filed:acreage_report:140',
      ),
    ).toBe(true);
    expect(
      complianceFiledDay(
        filed.state.programsState?.applications ?? [],
        'acreage_report',
        0,
      ),
    ).toBe(140);
    const requirement = COMPLIANCE_FILING_REQUIREMENTS.find(
      (candidate) => candidate.id === 'acreage_report',
    );
    if (requirement === undefined) throw new Error('missing requirement');
    const evaluation = evaluateComplianceFiling(
      requirement,
      { filedDay: 140 },
      140,
    );
    expect(evaluation.state).toBe('late');
    expect(evaluation.penaltyCents).toBe(7_500);
  });

  test('ignores a caller-supplied filed day in favour of the clock', async () => {
    const run = await createRun({ seed: 'file-report-invalid' });
    const state = { ...run.state, clock: { ...run.state.clock, day: 140 } };
    const filed = invokeCompliance(state, 'file_report', {
      report_type: 'acreage_report',
      filedDay: 400,
    });
    expect(filed.code).toBe('OK');
    expect((filed.data as Record<string, unknown>)['filedDay']).toBe(140);
    expect(
      (filed.state.programsState?.applications ?? []).includes(
        'filed:acreage_report:140',
      ),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#compliance Night sweeper]]
describe('compliance Night sweeper', () => {
  test('an FSA acreage report satisfies only its crop year compliance filing', async () => {
    const run = await createRun({ seed: 'fsa-compliance-year-scope' });
    const state = { ...run.state, clock: { ...run.state.clock, day: 120 } };
    const filing = financeToolEntries.find(
      (entry) => entry.tool.name === 'file_acreage_report',
    );
    if (filing === undefined) throw new Error('missing acreage filing tool');
    const filed = filing.tool.invoke(state, {
      crop: 'corn',
      filedAcres: state.fields[0]?.acres ?? 20,
      yearIndex: state.clock.yearIndex,
    });
    expect(filed.code).toBe('OK');
    const applications = filed.state.programsState?.applications ?? [];
    expect(complianceFiledDay(applications, 'acreage_report', 0)).toBe(120);
    expect(complianceFiledDay(applications, 'acreage_report', 1)).toBeNull();

    const nextYear = nightTick(filed.state, 138, 1);
    expect(
      nextYear.notices.some(
        (notice) =>
          notice.id === 'NOTICE-COMPLIANCE-MISSING-PENALTY-acreage_report-1',
      ),
    ).toBe(true);
  });

  test('posts penalty and reputation for a filed-late report', async () => {
    const run = await createRun({ seed: 'compliance-sweep' });
    const state = { ...run.state, clock: { ...run.state.clock, day: 140 } };
    const filed = invokeCompliance(state, 'file_report', {
      report_type: 'acreage_report',
    });
    const finesBefore = accountBalanceCents(filed.state.ledger, 'fines');
    const next = nightTick(withFiledLabourObligations(filed.state), 200);
    expect(accountBalanceCents(next.ledger, 'fines')).toBe(
      finesBefore + 14_500,
    );
    expect(
      next.notices.some((notice) => notice.code === 'COMPLIANCE_PENALTY'),
    ).toBe(true);
    expect(
      (next.programsState?.applications ?? []).includes(
        compliancePenalizedKey('acreage_report', 0),
      ),
    ).toBe(true);
    // Exactly once.
    const again = nightTick(next, 201);
    expect(accountBalanceCents(again.ledger, 'fines')).toBe(
      finesBefore + 14_500,
    );
  });

  test('penalizes unfiled fixed-deadline requirements once at Night', async () => {
    const run = await createRun({ seed: 'compliance-unfiled' });
    const finesBefore = accountBalanceCents(run.state.ledger, 'fines');
    const next = nightTick(withFiledLabourObligations(run.state), 300);
    expect(accountBalanceCents(next.ledger, 'fines')).toBe(
      finesBefore + 82_000,
    );
    expect(
      next.notices.some(
        (notice) =>
          notice.code === 'COMPLIANCE_PENALTY' &&
          notice.message.includes('not filed'),
      ),
    ).toBe(true);
    const applications = next.programsState?.applications ?? [];
    expect(applications).toContain(complianceMissingKey('acreage_report', 0));
    expect(applications).not.toContain(
      complianceMissingKey('movement_records', 0),
    );
    const again = nightTick(next, 301);
    expect(accountBalanceCents(again.ledger, 'fines')).toBe(
      finesBefore + 82_000,
    );
    expect(
      again.notices.filter(
        (notice) =>
          notice.id === 'NOTICE-COMPLIANCE-MISSING-PENALTY-acreage_report-0',
      ),
    ).toHaveLength(1);
  });

  test('granted force majeure extends the deadline and waives the penalty', async () => {
    const run = await createRun({ seed: 'compliance-fm' });
    const state = { ...run.state, clock: { ...run.state.clock, day: 140 } };
    const filed = invokeCompliance(state, 'file_report', {
      report_type: 'acreage_report',
    });
    const forced: FarmState = {
      ...filed.state,
      forceMajeure: { zeroTicks: 40, windowTicks: 40, filed: true },
    };
    const finesBefore = accountBalanceCents(forced.ledger, 'fines');
    const next = nightTick(withFiledLabourObligations(forced), 200);
    expect(accountBalanceCents(next.ledger, 'fines')).toBe(finesBefore + 7_000);
    expect(
      next.notices.some((notice) => notice.code === 'COMPLIANCE_WAIVED'),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#compliance seam codecs]]
describe('compliance seam codecs', () => {
  test('reads filed and applied days from the applications seam', () => {
    const apps = ['filed:acreage_report:140', 'applied:movement_records:12'];
    expect(complianceFiledDay(apps, 'acreage_report')).toBe(140);
    expect(complianceFiledDay(apps, 'lease_notice')).toBeNull();
    expect(complianceAppliedDay(apps, 'movement_records')).toBe(12);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(COMPLIANCE_FILING_REQUIREMENTS).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(complianceAppliedDay).not.toBeAny();
expectTypeOf(complianceFiledDay).not.toBeAny();
expectTypeOf(compliancePenalizedKey).not.toBeAny();
expectTypeOf(complianceToolEntries).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(depreciationExpenseCents).not.toBeAny();
expectTypeOf(evaluateComplianceFiling).not.toBeAny();
expectTypeOf(expensingDeductionCents).not.toBeAny();
expectTypeOf(underpaymentPenalty).not.toBeAny();
