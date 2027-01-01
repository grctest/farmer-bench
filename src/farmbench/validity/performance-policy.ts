/** Published performance budget and p95 baseline policy kept in a leaf module. */
// @lat: [[validity#Validity#Calibration and performance]]
// @lat: [[validity#Validity#Calibration and performance#Machine-readable acceptance blockers]]

/** Structured performance budget exchanged between performance callers. */
export interface PerformanceBudget {
  readonly label: string;
  readonly maxMs: number;
  readonly description: string;
  /** True when the number is a provisional guardrail, not a measured bound. */
  readonly provisional?: boolean;
}

/** Wall-clock budgets for hot paths; values are provisional guardrails. */
export const PERFORMANCE_BUDGETS: readonly PerformanceBudget[] = [
  {
    label: 'tick',
    maxMs: 50,
    description: 'one canonical phase tick (13 live systems)',
    // The live 1 m Night tick has been measured around two seconds; 50 ms is a
    // bench-shaped guardrail, disclosed as provisional rather than a bound.
    provisional: true,
  },
  { label: 'observation', maxMs: 25, description: 'agent observation build' },
  { label: 'dispatch_round', maxMs: 100, description: 'one dispatcher round' },
  {
    label: 'provider_day',
    maxMs: 120_000,
    description: 'full provider day loop',
  },
  {
    label: 'catalog_load',
    maxMs: 2_000,
    description: 'full catalog bundle load',
  },
  { label: 'scoring', maxMs: 50, description: 'run scoring pass' },
];

/** Committed local baseline tolerances for benchmark-shaped workloads. */
export const PERFORMANCE_BASELINE = {
  schemaVersion: 1,
  label: 'local-reference-v1',
  toleranceMultiplier: 3,
  expectedP95Ms: {
    scoring_full: 250,
    phase_commit: 500,
    archive_write: 2_000,
    archive_verify: 2_000,
    manifest_write: 1_000,
    grid_night_close: 100,
    // Live 1 m grid Night close over the real field geometry (seed-1
    // 200 x 809 cells, 18 layers), pinned from the committed full-year
    // baseline `realism/baseline/2026-12-01/baseline.perf.json`
    // (`gridNightCloseP95Ms: 53.64`).
    grid_live_night_close: 53.64,
    provider_day: 120_000,
  },
} as const;

export const REQUIRED_PROFILE_LABELS = [
  'scoring_full',
  'grid_night_close',
  'grid_live_night_close',
  'phase_commit',
  'archive_write',
  'archive_verify',
  'manifest_write',
  'provider_day',
] as const;

/**
 * Explicit mapping between the budget label family and the committed p95
 * profile label family. A `null` side is a documented exclusion: the two
 * suites measure different workloads and a label without a counterpart must be
 * visible instead of silently unmatched.
 */
export interface PerformanceLabelAlignment {
  readonly budgetLabel: string | null;
  readonly profileLabel: string | null;
  readonly note: string;
}

export const PERFORMANCE_LABEL_ALIGNMENT: readonly PerformanceLabelAlignment[] =
  [
    {
      budgetLabel: 'tick',
      profileLabel: 'grid_night_close',
      note: 'one grid Night close tick (synthetic parity fixture)',
    },
    {
      budgetLabel: null,
      profileLabel: 'grid_live_night_close',
      note: 'baseline-only: live 1 m grid Night close over the real field geometry',
    },
    {
      budgetLabel: 'observation',
      profileLabel: null,
      note: 'budget-only: observation build has no p95 baseline',
    },
    {
      budgetLabel: 'dispatch_round',
      profileLabel: null,
      note: 'budget-only: dispatcher round has no p95 baseline',
    },
    {
      budgetLabel: 'provider_day',
      profileLabel: 'provider_day',
      note: 'full provider day loop',
    },
    {
      budgetLabel: 'catalog_load',
      profileLabel: null,
      note: 'budget-only: catalog load is measured once at suite start',
    },
    {
      budgetLabel: 'scoring',
      profileLabel: 'scoring_full',
      note: 'full run scoring pass',
    },
    {
      budgetLabel: null,
      profileLabel: 'phase_commit',
      note: 'baseline-only: phase commit cost has no wall-clock budget',
    },
    {
      budgetLabel: null,
      profileLabel: 'archive_write',
      note: 'baseline-only: archive write has no wall-clock budget',
    },
    {
      budgetLabel: null,
      profileLabel: 'archive_verify',
      note: 'baseline-only: archive verify has no wall-clock budget',
    },
    {
      budgetLabel: null,
      profileLabel: 'manifest_write',
      note: 'baseline-only: manifest write has no wall-clock budget',
    },
  ];

/** Reports budget or baseline labels that have no alignment row. */
export function performanceLabelAlignmentProblems(
  alignment: readonly PerformanceLabelAlignment[] = PERFORMANCE_LABEL_ALIGNMENT,
  budgets: readonly PerformanceBudget[] = PERFORMANCE_BUDGETS,
  baselineLabels: readonly string[] = Object.keys(
    PERFORMANCE_BASELINE.expectedP95Ms,
  ),
): readonly string[] {
  const problems: string[] = [];
  const budgetLabels = new Set(budgets.map((budget) => budget.label));
  const profileLabels = new Set(baselineLabels);
  const coveredBudget = new Set<string>();
  const coveredProfile = new Set<string>();
  for (const row of alignment) {
    if (row.budgetLabel !== null) {
      if (!budgetLabels.has(row.budgetLabel)) {
        problems.push(`unknown budget label in alignment: ${row.budgetLabel}`);
      }
      if (coveredBudget.has(row.budgetLabel)) {
        problems.push(`duplicate budget label alignment: ${row.budgetLabel}`);
      }
      coveredBudget.add(row.budgetLabel);
    }
    if (row.profileLabel !== null) {
      if (!profileLabels.has(row.profileLabel)) {
        problems.push(
          `unknown profile label in alignment: ${row.profileLabel}`,
        );
      }
      if (coveredProfile.has(row.profileLabel)) {
        problems.push(`duplicate profile label alignment: ${row.profileLabel}`);
      }
      coveredProfile.add(row.profileLabel);
    }
    if (row.budgetLabel === null && row.profileLabel === null) {
      problems.push('alignment row names neither a budget nor a profile label');
    }
  }
  for (const label of budgetLabels) {
    if (!coveredBudget.has(label)) {
      problems.push(`budget label has no baseline alignment: ${label}`);
    }
  }
  for (const label of profileLabels) {
    if (!coveredProfile.has(label)) {
      problems.push(`baseline label has no budget alignment: ${label}`);
    }
  }
  return problems;
}
