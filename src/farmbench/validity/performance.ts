/** Defines performance budgets and measurement helpers for benchmark runs. */
import { loadCatalogBundle } from '../catalog/loader.ts';
import { createRun, endPhase } from '../engine/facade.ts';
import { buildObservation } from '../engine/observe.ts';
import { scoreFarmRun } from '../engine/scoring.ts';
import { ScriptedProvider } from '../providers/scripted.ts';
import { runProviderDay } from '../providers/session.ts';
import { createSession, invokeTool } from '../runner/dispatcher.ts';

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

/** Measures a synchronous function and checks its budget.
 *
 * One warmup call absorbs JIT/loading effects, then the median of four timed
 * calls is budgeted: single wall-clock samples are NTP-step-vulnerable and too
 * noisy for 1 m vs 10 m grid comparisons. performance.now() gives sub-ms
 * monotonic time; Date.now() must not be used for budgets.
 */
export function measureBudget<T>(
  label: string,
  fn: () => T,
  samples = 4,
): { readonly value: T; readonly check: BudgetCheck } {
  fn();
  let value = fn();
  const elapsed: number[] = [];
  for (let index = 0; index < Math.max(1, samples); index += 1) {
    const started = performance.now();
    value = fn();
    elapsed.push(performance.now() - started);
  }
  return { value, check: checkBudget(label, medianElapsed(elapsed)) };
}

/** Measures an async function and checks its budget (warmed up, median of samples). */
export async function measureBudgetAsync<T>(
  label: string,
  fn: () => Promise<T>,
  samples = 4,
): Promise<{ readonly value: T; readonly check: BudgetCheck }> {
  await fn();
  let value = await fn();
  const elapsed: number[] = [];
  for (let index = 0; index < Math.max(1, samples); index += 1) {
    const started = performance.now();
    value = await fn();
    elapsed.push(performance.now() - started);
  }
  return { value, check: checkBudget(label, medianElapsed(elapsed)) };
}

/** Median of sampled elapsed times, rounded up to whole budget milliseconds. */
function medianElapsed(elapsed: readonly number[]): number {
  const sorted = [...elapsed].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return Math.ceil(sorted[middle] ?? 0);
  }
  return Math.ceil(((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2);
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
  // Build the run OUTSIDE the timing window: the tick budget must measure one
  // endPhase, not catalog loading + state construction.
  const baseRun = await createRun({ seed: 'performance', catalog });
  const ticked = await measureBudgetAsync('tick', async () =>
    endPhase(baseRun),
  );
  checks.push(ticked.check);
  const run = ticked.value;
  checks.push(
    measureBudget('observation', () => buildObservation(run.state)).check,
  );
  checks.push(
    measureBudget('scoring', () => scoreFarmRun(run.state, run.state)).check,
  );
  // Dispatcher round: one tool call through a fresh session (a get_* read, so
  // the measurement does not mutate farm state).
  const dispatch = await measureBudgetAsync('dispatch_round', async () => {
    const session = createSession(baseRun);
    return invokeTool(session, 'get_observation');
  });
  checks.push(dispatch.check);
  // Provider day: a full scripted day loop against a fresh session.
  const providerDay = await measureBudgetAsync('provider_day', async () => {
    const session = createSession(baseRun);
    return runProviderDay(session, new ScriptedProvider([]), {
      model: 'performance-scripted',
    });
  });
  checks.push(providerDay.check);
  const summary = summarizeBudgetChecks(checks);
  return { checks, pass: summary.pass, failures: summary.failures };
}
