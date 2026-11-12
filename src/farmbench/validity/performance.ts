/** Defines performance budgets and measurement helpers for benchmark runs. */
import { loadCatalogBundle } from '../catalog/loader.ts';
import { createRun, endPhase } from '../engine/facade.ts';
import { buildObservation } from '../engine/observe.ts';
import { computeNav } from '../engine/scoring.ts';

/** Structured performance budget exchanged between performance callers. */
export interface PerformanceBudget {
  readonly label: string;
  readonly maxMs: number;
  readonly description: string;
}

/** Wall-clock budgets for hot paths; values are provisional guardrails. */
export const PERFORMANCE_BUDGETS: readonly PerformanceBudget[] = [
  { label: 'tick', maxMs: 50, description: 'single 12-system tick' },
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

/** Structured budget check exchanged between performance callers. */
export interface BudgetCheck {
  readonly label: string;
  readonly elapsedMs: number;
  readonly maxMs: number;
  readonly pass: boolean;
}

/** Checks one elapsed measurement against its named budget. */
export function checkBudget(label: string, elapsedMs: number): BudgetCheck {
  const budget = PERFORMANCE_BUDGETS.find((entry) => entry.label === label);
  if (budget === undefined) {
    throw new RangeError(`unknown performance budget: ${label}`);
  }
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) {
    throw new RangeError(
      'elapsed milliseconds must be finite and non-negative',
    );
  }
  return {
    label,
    elapsedMs,
    maxMs: budget.maxMs,
    pass: elapsedMs <= budget.maxMs,
  };
}

/** Measures a synchronous function and checks its budget. */
export function measureBudget<T>(
  label: string,
  fn: () => T,
): { readonly value: T; readonly check: BudgetCheck } {
  const started = Date.now();
  const value = fn();
  return { value, check: checkBudget(label, Date.now() - started) };
}

/** Measures an async function and checks its budget. */
export async function measureBudgetAsync<T>(
  label: string,
  fn: () => Promise<T>,
): Promise<{ readonly value: T; readonly check: BudgetCheck }> {
  const started = Date.now();
  const value = await fn();
  return { value, check: checkBudget(label, Date.now() - started) };
}

/** Summarizes budget checks with an overall pass flag. */
export function summarizeBudgetChecks(checks: readonly BudgetCheck[]): {
  readonly pass: boolean;
  readonly failures: readonly string[];
} {
  return {
    pass: checks.every((check) => check.pass),
    failures: checks
      .filter((check) => !check.pass)
      .map(
        (check) => `${check.label}: ${check.elapsedMs}ms > ${check.maxMs}ms`,
      ),
  };
}

/** Structured performance suite result exchanged between performance callers. */
export interface PerformanceSuiteResult {
  readonly checks: readonly BudgetCheck[];
  readonly pass: boolean;
  readonly failures: readonly string[];
}

/**
 * Measures the hot paths named by with the shipped catalogs. The first
 * call includes catalog loading; repeated calls still exercise state creation.
 */
export async function runPerformanceSuite(): Promise<PerformanceSuiteResult> {
  const checks: BudgetCheck[] = [];
  const catalogLoad = await measureBudgetAsync('catalog_load', () =>
    loadCatalogBundle(),
  );
  checks.push(catalogLoad.check);
  const catalog = catalogLoad.value;
  const created = await measureBudgetAsync('tick', async () => {
    const run = await createRun({ seed: 'performance', catalog });
    return endPhase(run);
  });
  checks.push(created.check);
  const run = created.value;
  checks.push(
    measureBudget('observation', () => buildObservation(run.state)).check,
  );
  checks.push(measureBudget('scoring', () => computeNav(run.state)).check);
  const summary = summarizeBudgetChecks(checks);
  return { checks, pass: summary.pass, failures: summary.failures };
}
