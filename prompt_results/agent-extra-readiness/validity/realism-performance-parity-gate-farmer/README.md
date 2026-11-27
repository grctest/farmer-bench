# Realism-performance-parity-gate farmer — audit index

Auditor comparing `standard` and `realism_v1` under one validity lens: enabling realism must stay inside published performance budgets **without changing `standard` run hashes**.

Docs read source-first: `lat.md/validity.md#Calibration and performance`/`#Performance profile evidence`, `lat.md/engine-support.md#Zones and spatial readers`, `lat.md/runner-internals.md#Concurrency and commit helpers`, `lat.md/spatial-realism.md`, plus remaining non-test `lat.md/*.md` and root `README.md`.

- Verdict: **Partially functional.** Sharded/inline night-close parity holds exactly (runtime probe), and the profile artifact schema carries the required metadata. But the profile suite that covers realism-heavy labels has **no caller**, so the live release budget gate measures only 6 engine/provider hot paths and never the grid night-close or persistence cases; no agent-visible path produces the artifact or flags a p95 regression.
- Evidence classes: source-verified, runtime-probed (commands recorded below).

## Stage documents

| # | Stage | Doc | Result |
|---|---|---|---|
| 1 | Ruleset parity | [01-ruleset-parity.md](01-ruleset-parity.md) | `standard` forces zones/grid off; no fixed-seed hash probe run. |
| 2 | Sharded vs inline | [02-sharded-vs-inline.md](02-sharded-vs-inline.md) | Bit-identical value on the synthetic input — runtime-probed. |
| 3 | Budget coverage | [03-budget-coverage.md](03-budget-coverage.md) | Live budget suite omits grid/persistence labels; comparator has no caller. |
| 4 | Regression detection | [04-regression-detection.md](04-regression-detection.md) | A p95 breach can be computed but cannot block anything. |
| 5 | Evidence | [05-evidence.md](05-evidence.md) | Metadata fields exist in the type; no artifact is ever written. |

## Findings

- [findings-and-fixes.md](findings-and-fixes.md) — 6 severity-ranked findings.

## Probes actually run

1. Inline `bun -e`: `nightCloseSync` vs `nightCloseShardedInline` on 1,024 cells / 128 herd entries → both `0.8499602575533354`, delta `0`, `workers:0/fallback:true` vs `workers:1/fallback:false`.
2. Inline `bun -e`: `comparePerformanceProfile` with `scoring_full.p95Ms=751` → `pass:false`, `failures:["scoring_full: p95 751ms > 750ms"]`; `checkBudget('grid_night_close',10)` → `RangeError: unknown performance budget: grid_night_close`.
3. `bun run scripts/validity-gates.ts --self-check --pretty` → six budget labels only (`catalog_load,tick,observation,scoring,dispatch_round,provider_day`), all pass; no profile artifact emitted.
