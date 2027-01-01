/** Performance budget, baseline and publication-gate contracts. */
import { describe, expect, test } from 'bun:test';
import {
  performanceEvidenceValid,
  validityReleaseReport,
} from '../../../src/farmbench/validity/gates.ts';
import {
  checkBudget,
  PERFORMANCE_BASELINE,
  PERFORMANCE_BUDGETS,
  PERFORMANCE_LABEL_ALIGNMENT,
  performanceLabelAlignmentProblems,
  summarizeBudgetChecks,
} from '../../../src/farmbench/validity/performance.ts';

// @lat: [[unit-validity#Validity unit tests#evidence is verified, not trusted]]
describe('performance budget and baseline policy', () => {
  test('a provisional budget miss is advisory and a measured miss fails', () => {
    const advisory = summarizeBudgetChecks([
      checkBudget('tick', 5_000),
      checkBudget('observation', 5),
    ]);
    expect(advisory.pass).toBe(true);
    expect(advisory.failures).toEqual([]);
    expect(advisory.advisoryFailures).toEqual(['tick: 5000ms > 50ms']);

    const failed = summarizeBudgetChecks([checkBudget('observation', 26)]);
    expect(failed.pass).toBe(false);
    expect(failed.failures).toEqual(['observation: 26ms > 25ms']);
  });

  test('every budget and baseline label has an explicit alignment row', () => {
    expect(performanceLabelAlignmentProblems()).toEqual([]);
    const budgetLabels = PERFORMANCE_BUDGETS.map((budget) => budget.label);
    const baselineLabels = Object.keys(PERFORMANCE_BASELINE.expectedP95Ms);
    const alignedBudgets = PERFORMANCE_LABEL_ALIGNMENT.flatMap((row) =>
      row.budgetLabel === null ? [] : [row.budgetLabel],
    );
    const alignedProfiles = PERFORMANCE_LABEL_ALIGNMENT.flatMap((row) =>
      row.profileLabel === null ? [] : [row.profileLabel],
    );
    expect([...alignedBudgets].sort()).toEqual([...budgetLabels].sort());
    expect([...alignedProfiles].sort()).toEqual([...baselineLabels].sort());
    // An unaligned budget label is reported instead of silently unmatched.
    expect(
      performanceLabelAlignmentProblems(
        PERFORMANCE_LABEL_ALIGNMENT.filter((row) => row.budgetLabel !== 'tick'),
      ),
    ).toContain('budget label has no baseline alignment: tick');
  });

  test('a failing performance section blocks the release report', () => {
    const failing = {
      suitePass: false,
      suiteFailures: ['scoring: 51ms > 50ms'],
      profilePass: false,
      profileFailures: ['scoring_full: p95 751ms > 750ms'],
    };
    expect(performanceEvidenceValid(failing)).toBe(true);
    const report = validityReleaseReport({ performance: failing }, {});
    expect(report.publishable).toBe(false);
    expect(report.performance.pass).toBe(false);
    expect(report.performance.failures).toEqual([
      'scoring: 51ms > 50ms',
      'scoring_full: p95 751ms > 750ms',
    ]);
    // The strict profile requires the section; the default profile does not.
    const missing = validityReleaseReport({}, {});
    expect(missing.performance.failures).toEqual([
      'performance evidence is missing',
    ]);
    expect(validityReleaseReport({}, {}, 'default').performance.pass).toBe(
      true,
    );
    // A malformed section fails closed rather than passing on shape.
    expect(performanceEvidenceValid({ suitePass: 'yes' })).toBe(false);
    expect(
      validityReleaseReport(
        { performance: { suitePass: 'yes' } as never },
        {},
        'default',
      ).performance.pass,
    ).toBe(false);
  });

  test('a passing performance section with inconsistent failures fails closed', () => {
    const inconsistent = validityReleaseReport(
      {
        performance: {
          suitePass: true,
          suiteFailures: ['tick: 5000ms > 50ms'],
          profilePass: true,
          profileFailures: [],
        },
      },
      {},
      'default',
    );
    expect(inconsistent.performance.pass).toBe(false);
    expect(inconsistent.performance.failures).toEqual(['tick: 5000ms > 50ms']);
  });
});
