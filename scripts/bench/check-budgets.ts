/**
 * CI bench gate (Agent H). Reads `realism/bench/bench.json` (H parallel
 * bench output) and fails on regression without touching PRE-frozen
 * `tick-bench.ts`. Wired by `.github/workflows/bench.yml`.
 *
 * Usage: bun scripts/bench/check-budgets.ts [--json path] [--baseline path]
 */
export {};

const jsonPath = (() => {
  const flagIndex = process.argv.indexOf('--json');
  const flagValue = flagIndex === -1 ? undefined : process.argv[flagIndex + 1];
  if (
    flagIndex !== -1 &&
    (flagValue === undefined || flagValue.startsWith('--'))
  )
    throw new Error('--json requires a value');
  return flagValue ?? 'realism/bench/bench.json';
})();
const baselinePath = (() => {
  const flagIndex = process.argv.indexOf('--baseline');
  const flagValue = flagIndex === -1 ? undefined : process.argv[flagIndex + 1];
  if (
    flagIndex !== -1 &&
    (flagValue === undefined || flagValue.startsWith('--'))
  )
    throw new Error('--baseline requires a value');
  return flagValue ?? 'realism/baseline/2026-11-11/baseline.perf.json';
})();

interface BenchJson {
  readonly determinism?: { readonly identical?: boolean };
  readonly perWorker?: Readonly<
    Record<string, { readonly ms?: { readonly p95?: number } }>
  >;
  readonly realism?: { readonly p95?: number };
  readonly syntheticRealism?: { readonly p95?: number };
  readonly budgetsMet?: { readonly realismMet?: boolean };
}

const raw = JSON.parse(await Bun.file(jsonPath).text()) as BenchJson;
const failures: string[] = [];

const identical = raw.determinism?.identical;
if (identical === false) failures.push('determinism: worker counts disagree');

const realismP95 =
  raw.perWorker?.['0']?.ms?.p95 ??
  raw.syntheticRealism?.p95 ??
  raw.realism?.p95;
if (realismP95 === undefined) {
  failures.push('bench.json has no realism p95 (perWorker[0].ms.p95)');
} else if (!(realismP95 <= 500)) {
  failures.push(`realism p95 ${realismP95}ms exceeds 500ms budget`);
}

// Standard-tick regression vs baseline x1.1 when both are present.
try {
  const base = JSON.parse(await Bun.file(baselinePath).text()) as {
    standard?: { seed1?: { p95Ms?: number } };
  };
  const budget = (base.standard?.seed1?.p95Ms ?? NaN) * 1.1;
  const standardP95 = (raw as { standard?: { p95?: number } }).standard?.p95;
  if (
    standardP95 !== undefined &&
    Number.isFinite(budget) &&
    !(standardP95 <= budget)
  ) {
    failures.push(
      `standard p95 ${standardP95}ms exceeds baseline x1.1 (${budget.toFixed(3)}ms)`,
    );
  }
} catch {
  // No baseline available — realism budget + determinism still gate.
}

if (failures.length > 0) {
  console.error(`BENCH GATE FAIL (${jsonPath}): ${failures.join('; ')}`);
  process.exit(1);
}
console.log(`BENCH GATE PASS (${jsonPath})`);
