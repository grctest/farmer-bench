/**
 * CI bench gate (Agent H). Reads `realism/bench/bench.json` (the full-year
 * single-mode output of `tick-bench --year`) plus the committed
 * `realism/baseline/<dated-dir>/baseline.perf.json`, and fails when either p95 exceeds
 * the published multiplier of baseline. Legacy synthetic p95 and determinism
 * checks are retained for artifacts that carry those fields.
 *
 * Usage: bun scripts/bench/check-budgets.ts [--json path]
 */
import { readdir } from 'node:fs/promises';

/** Bounded, published p95 regression tolerance; keep in sync with tick-bench.ts. */
const P95_REGRESSION_MULTIPLIER = 1.25;
const BASELINE_DIR = 'realism/baseline';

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

interface BenchJson {
  readonly determinism?: { readonly identical?: boolean };
  readonly perWorker?: Readonly<
    Record<string, { readonly ms?: { readonly p95?: number } }>
  >;
  readonly realism?: { readonly p95?: number };
  readonly syntheticRealism?: { readonly p95?: number };
  readonly budgetsMet?: { readonly realismMet?: boolean };
  readonly seed?: string;
  readonly fullYear?: {
    readonly tick?: { readonly p95?: number };
    readonly gridNightClose?: { readonly p95?: number };
  };
}

interface BaselineJson {
  readonly seed?: string;
  readonly toleranceMultiplier?: number;
  readonly fullYear?: {
    readonly tickP95Ms?: number;
    readonly gridNightCloseP95Ms?: number;
  };
}

/** Latest seed-compatible committed baseline, or null when none is readable. */
async function loadBaseline(
  seed: string | undefined,
): Promise<BaselineJson | null> {
  let dirs: readonly string[] = [];
  try {
    dirs = (await readdir(BASELINE_DIR, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return null;
  }
  for (let index = dirs.length - 1; index >= 0; index -= 1) {
    const dir = dirs[index];
    if (dir === undefined) continue;
    try {
      const parsed = JSON.parse(
        await Bun.file(`${BASELINE_DIR}/${dir}/baseline.perf.json`).text(),
      ) as BaselineJson;
      if (
        seed === undefined ||
        parsed.seed === undefined ||
        parsed.seed === seed
      ) {
        return parsed;
      }
    } catch {}
  }
  return null;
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
  if (raw.fullYear === undefined) {
    failures.push('bench.json has no realism p95 (perWorker[0].ms.p95)');
  }
} else if (!(realismP95 <= 500)) {
  failures.push(`realism p95 ${realismP95}ms exceeds 500ms budget`);
}

if (raw.fullYear !== undefined) {
  const baseline = await loadBaseline(raw.seed);
  if (baseline === null) {
    failures.push('no readable realism/baseline/*/baseline.perf.json');
  } else {
    const comparisons = [
      {
        label: 'tick',
        measured: raw.fullYear.tick?.p95,
        base: baseline.fullYear?.tickP95Ms,
      },
      {
        label: 'grid night-close',
        measured: raw.fullYear.gridNightClose?.p95,
        base: baseline.fullYear?.gridNightCloseP95Ms,
      },
    ];
    for (const { label, measured, base } of comparisons) {
      if (measured === undefined || base === undefined) {
        failures.push(`full-year ${label}: missing p95 (measured or baseline)`);
        continue;
      }
      const limit = base * P95_REGRESSION_MULTIPLIER;
      if (!(measured <= limit)) {
        failures.push(
          `full-year ${label} p95 ${measured.toFixed(3)}ms exceeds baseline x${P95_REGRESSION_MULTIPLIER} (${limit.toFixed(3)}ms)`,
        );
      }
    }
  }
}

if (failures.length > 0) {
  console.error(`BENCH GATE FAIL (${jsonPath}): ${failures.join('; ')}`);
  process.exit(1);
}
console.log(
  `BENCH GATE PASS (${jsonPath}; p95 baseline tolerance x${P95_REGRESSION_MULTIPLIER})`,
);
