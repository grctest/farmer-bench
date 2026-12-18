# Findings and fixes

Severity-ranked. Every finding cites a file/symbol pair and its live-caller chain (or, where stated, the cheap probe result). No tests, benches or season simulations were run; all chains below were read statically.

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 3 | H-1, H-2, H-3 |
| Medium | 10 | M-1 ... M-10 |
| Low | 9 | L-1 ... L-9 |

---

## High

### H-1 - The performance-budget suite has no release, `check` or CI caller

- **Evidence:** `src/farmbench/validity/performance.ts#runPerformanceSuite` (lines 160-198) -> `scripts/validity-gates.ts#runSelfCheck` (line 371) -> `scripts/validity-gates.ts#main` (`--self-check`, line 109). No caller in `scripts/release.ts#RELEASE_COMMANDS` (lines 118-191), none in `package.json`'s `check`, and there is no in-repo CI workflow.
- **Impact:** A breach of `PERFORMANCE_BUDGETS` (`tick` 50 ms, `observation` 25 ms, `dispatch_round` 100 ms, ...) cannot block a release or a publication. The only path that runs it is a manual script mode, and its `pass` bit is also entangled with an always-red release report (M-9).
- **Fix:** Add a budget step to `RELEASE_COMMANDS`, e.g. `{ name: 'performance-budgets', command: ['bun','run','validity:gates','--','--self-check'] }`, or call `runPerformanceSuite()` from `scripts/validity-gates.ts#runCollection` and AND `performance.pass` into its `publishable`. Add the same step to `package.json` `check`.

### H-2 - The only automated perf gate validates a stale artifact against itself

- **Evidence:** `package.json` `check` -> `bun run check-budgets` -> `scripts/bench/check-budgets.ts` reads `realism/bench/bench.json` and `realism/baseline/2026-12-01/baseline.perf.json` (`loadBaseline`, lines 42-77; full-year comparison, lines 109-141). Nothing in `check` regenerates the bench; `bench:year` is a manual `package.json` script (`scripts/bench/tick-bench.ts --year`).
- **Impact:** The gate compares a committed measurement with a committed baseline. A code change that slows the tick does not change either file, so the gate still passes. It only catches someone editing the artifact or the baseline.
- **Fix:** In `scripts/bench/check-budgets.ts`, refuse a `bench.json` without a generation stamp, and run `tick-bench --year` (or a bounded subset) as part of the gate so the comparison is against a fresh measurement.

### H-3 - The committed baseline ratifies a 125x budget breach

- **Evidence:** `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS` (`tick: 50 ms`, line 41) versus `realism/bench/bench.json` `fullYear.tick.p95 = 6265.164` and `realism/baseline/2026-12-01/baseline.perf.json` `tickP95Ms = 6265.164`. `scripts/bench/check-budgets.ts#P95_REGRESSION_MULTIPLIER` is 1.25, so the limit is 7,831.455 ms and the gate passes. `lat.md/validity.md` § *Calibration and performance* itself records a ~2 s live Night tick against the 50 ms guardrail.
- **Impact:** "Committed baseline" here means "current slowness", not a budget. The gate tolerates a quarter more regression on a number 125x the published budget. The 500 ms synthetic budget is not applied to this artifact because `realismP95` is undefined and the `fullYear` branch only uses the baseline (lines 96-107).
- **Fix:** Ratchet `tickP95Ms` toward the 50 ms budget (or publish an explicit interim multiple with owner and expiry), and use one tolerance language across `PERFORMANCE_BASELINE.toleranceMultiplier` (3) and `P95_REGRESSION_MULTIPLIER` (1.25).

---

## Medium

### M-1 - The `catalog_load` budget measures a cache hit

- **Evidence:** `src/farmbench/validity/performance.ts#measureBudgetAsync` (lines 113-121) warms up before timing; `#runPerformanceSuite` (lines 162-165) calls `loadCatalogBundle()`; `src/farmbench/catalog/loader.ts#loadCatalogBundle` is process-cached (`lat.md/catalog.md` § *Catalog cache*). Even in isolation the warmup fills the cache, so all timed samples are cache hits.
- **Impact:** The 2,000 ms `catalog_load` budget can never fail for the thing it names.
- **Fix:** Measure a cold load (`loadCatalogBundle({ fresh: true })`) or remove the label from `runPerformanceSuite`.

### M-2 - Budget and baseline label registries barely overlap

- **Evidence:** `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS` (`tick`, `observation`, `dispatch_round`, `provider_day`, `catalog_load`, `scoring`) versus `#PERFORMANCE_BASELINE.expectedP95Ms` (`scoring_full`, `phase_commit`, `archive_write`, `archive_verify`, `manifest_write`, `grid_night_close`, `provider_day`). Only `provider_day` is shared.
- **Impact:** The hottest path has a budget but no committed baseline; most persistence paths have a baseline but no budget. A regression can pass one registry and fail the other with no reconciliation, and the two use different tolerances (3x vs 1.25x in the bench).
- **Fix:** Define one label registry and assert at module load that `PERFORMANCE_BUDGETS` and `PERFORMANCE_BASELINE` cover it (see `lat.md/validity.md` § *Performance profile evidence*).

### M-3 - The grid baseline is measured on a toy raster

- **Evidence:** `src/farmbench/validity/performance.ts#syntheticNightCloseInput` defaults to 1,024 cells (line 489), used by `#runPerformanceProfile` for `grid_night_close` (lines 547-589); a live field is ~161,800 cells (`realism/bench/bench.json` `fullYear.cells`).
- **Impact:** The 100 ms p95 baseline and the shard parity digests are meaningful for determinism but not for real-field performance; the profile can pass while a real 1 m Night close is far slower.
- **Fix:** Measure `grid_night_close` on a field-sized raster or the live `GridWorld`.

### M-4 - No season-scale performance measurement in validity

- **Evidence:** `src/farmbench/validity/performance.ts#runPerformanceSuite` ticks one opening run (`endPhase(baseRun)`, line 171) and runs `provider_day` with `new ScriptedProvider([])` (lines 189-194). The only full-year measurement is `scripts/bench/tick-bench.ts --year`, outside validity and release.
- **Impact:** The 365-day agent workload (1,460 ticks, thousands of tool calls) is not represented by any validity budget; a season can be slow in aggregate while every sample here passes.
- **Fix:** Add a bounded fixed-seed multi-day driver sample (or a full-year tick sample) to the profile and use a provider script with at least one tool round.

### M-5 - Calibration acceptance has two implementations and one is discarded

- **Evidence:** `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` -> `scripts/calibration-report.ts#buildCalibrationRelease` (folds `acceptanceGate.ok` into `ok`) -> `#runCalibrationReport` (exit 1, lines 1442-1449). Separately `src/farmbench/validity/gates.ts#evaluateCalibration` (lines 1008-1069) re-derives band acceptance from metrics, and `src/farmbench/validity/evidence.ts#parseCalibrationEvidence` (lines 561-603) drops the `acceptanceGate` object written by the report.
- **Impact:** The two implementations can disagree - e.g. a registry blocker whose band is now inside its band blocks V8 (`openBlockers`) but not the acceptance gate (`blockerReconciliation.registered`). No single authority owns the verdict.
- **Fix:** Carry `acceptanceGate` through `parseCalibrationEvidence` and require `ok` in `evaluateCalibration`, or delete the V8 re-derivation and consume the gate directly.

### M-6 - The release chain cannot reach the performance step on a clean checkout

- **Evidence:** `scripts/release.ts#RELEASE_COMMANDS` runs `calibration-report` (lines 129-139) before `validity-gates --collect` (lines 140-157); `runCalibrationReport` exits 1 on the three open blockers (see `lat.md/validity.md` § *Machine-readable acceptance blockers*), so `runReleaseWorkflow` stops at lines 291-302. Independently, `--collect` requires `--base dist/validity-evidence-input.json` (`release.ts` line 17; `runCollection` lines 598-610), and `dist/` does not exist in the repo, so the step returns 1 before `runPerformanceProfile` (line 679).
- **Impact:** The one release-path performance gate is unreachable in practice; no operator can observe its verdict in a release run.
- **Fix:** Create an empty `dist/validity-evidence-input.json` when absent (or default `--base` to `{}`), and order a performance/budget report step before calibration so it runs and reports even when calibration is blocked.

### M-7 - The performance verdict is absent from the release artifacts

- **Evidence:** `scripts/release.ts#writeReleaseJson` (lines 453-527) records `validity.publishable`, `report`, `coverageContract`, `baselineGate` and `nightly`, but not `performanceParity`; `#flattenValidityEvidence` (lines 334-351) writes only `collection.evidence` to `dist/validity-evidence.json`, which the `validity-publish` step consumes.
- **Impact:** Neither `dist/release.json` nor the published evidence trail shows whether the performance comparison passed, so a later auditor cannot reconstruct the decision.
- **Fix:** Include `performanceParity` (and the budget summary when present) in `writeReleaseJson` and in the flattened evidence side-band.

### M-8 - No agent- or operator-facing performance surface

- **Evidence:** No tool or observation references `PERFORMANCE_BUDGETS`/`PERFORMANCE_BASELINE` (`rg` over `src/farmbench/tools` and `src/farmbench/engine/observe*.ts` is empty); the module is not exported from `src/farmbench/public/*.ts`; `src/_astro/src/game/release-evidence.ts#NOT_PUBLISHED_RELEASE_EVIDENCE` has no performance row, and no `/api` route serves it.
- **Impact:** An agent playing a season cannot see a budget or a breach, and an operator of the dashboard cannot either; the only readout is raw script JSON.
- **Fix:** Add a read-only `get_validity_status` (or observation field) sourced from the two constants, plus a dashboard evidence row/route.

### M-9 - The self-check verdict is entangled with an always-red release report

- **Evidence:** `scripts/validity-gates.ts#runSelfCheck` computes `harnessPass` from `performance.pass` and `performanceParity.pass` (lines 397-405) but `pass` additionally requires `release.publishable` (lines 425-429); V8 is red because of the open calibration blockers.
- **Impact:** The `--self-check` exit code is always 1, so an operator cannot use it to decide whether performance passed; the performance booleans are buried inside an aggregate that cannot be green.
- **Fix:** Report `harnessPass` and `release.publishable` separately with distinct exit codes or fields, so each verdict is readable on its own.

### M-10 - `farmbench publish` itself is performance-blind

- **Evidence:** `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` computes `allowed` from `report.publishable`, `verifiersSatisfied`, `evidenceComplete` and `strictProfileFailed` (lines 98-104); `ValidityGateId` in `src/farmbench/validity/gates.ts` has no performance gate, and no performance data enters `ValidityEvidence`.
- **Impact:** The release wrapper happens to run `--collect` first, but the publication command itself accepts a breached profile; a caller invoking `farmbench publish` directly gets no performance check.
- **Fix:** Add a performance evidence section to `ValidityEvidence` and check it in `evaluatePublicationGate` (or as a V-gate), failing closed when absent.

---

## Low

### L-1 - `performanceProfileGate` has no caller

- **Evidence:** `src/farmbench/validity/performance.ts#performanceProfileGate` (lines 872-881); `rg` finds only the definition in `src/`, `scripts/` and `tests/`.
- **Fix:** Call it from `scripts/validity-gates.ts#runProfile`/`#runCollection` with `{ strict: true }`, or remove it and the doc sentence in `lat.md/validity.md` § *Performance profile evidence*.

### L-2 - `liveGridTickReport` has no caller

- **Evidence:** `src/farmbench/validity/performance.ts#liveGridTickReport` (lines 352-378); only the definition exists.
- **Fix:** Wire it into the grid performance sample, or remove it and the doc sentence in `lat.md/validity.md` § *Calibration and performance*.

### L-3 - `verifyNightCloseParity` has no live caller

- **Evidence:** `src/farmbench/engine/spatial/parallel/pool.ts#verifyNightCloseParity` (line 164); `lat.md/spatial-internals.md` § *Shards and reference close* already states it has no live caller in `engine/` or `scripts/`.
- **Fix:** Call it from the performance profile's grid case (or the parallel bench) so the helper and the published parity verdict share one implementation.

### L-4 - Doc says budgets compare against `PERFORMANCE_BASELINE`

- **Evidence:** `lat.md/validity.md` § *Calibration and performance*: "`measureBudget` and `checkBudget` compare warmup/median samples with `PERFORMANCE_BASELINE`". The code (`src/farmbench/validity/performance.ts#checkBudget`, line 67) compares with `PERFORMANCE_BUDGETS`; the baseline is used only by `comparePerformanceProfile`.
- **Fix:** Correct the doc to name `PERFORMANCE_BUDGETS` for the per-sample check and `PERFORMANCE_BASELINE` for the profile comparison.

### L-5 - Two untimed warmups, documented as one

- **Evidence:** `src/farmbench/validity/performance.ts#measureBudget` lines 96-97 (`fn();` then `let value = fn();`) and `#measureBudgetAsync` lines 113-114; `lat.md/validity.md` says "one warmup call".
- **Fix:** Drop the extra untimed call or update the doc.

### L-6 - The profile artifact hash is not reproducible

- **Evidence:** `src/farmbench/validity/performance.ts#runPerformanceProfile` returns `generatedAt: new Date().toISOString()` (line 695), and `scripts/validity-gates.ts#runProfile` hashes the whole payload (`canonicalHash(payload)`).
- **Fix:** Hash `samples` and metadata only, or omit `generatedAt` from the hashed projection.

### L-7 - The gating path uses the non-strict comparison

- **Evidence:** `scripts/validity-gates.ts#runCollection` line 680 calls `comparePerformanceProfile`; `comparePerformanceProfile` skips a measured label with no baseline entry (`continue`, line 779). Only `#runProfile` uses `comparePerformanceProfileStrict` (line 285).
- **Fix:** Use the strict variant in `runCollection` too.

### L-8 - Budget uses median, baseline uses p95

- **Evidence:** `src/farmbench/validity/performance.ts#measureBudget` -> `#medianElapsed` (lines 125-132) -> `#checkBudget`; `#comparePerformanceProfile` reads `sample.p95Ms` (line 781).
- **Impact:** A heavy-tailed tick can pass the median budget while breaching the p95 baseline; the two verdicts describe different distributions.
- **Fix:** Budget on p95 (or publish both statistics with separate budgets).

### L-9 - Documented calibration helpers have no production caller

- **Evidence:** `src/farmbench/validity/calibration.ts#runCalibrationSweep` is called only from `tests/unit/zz-todo-v3-contracts.test.ts`; `calibrateCatalogRevenue` appears in `scripts/unused-exports-baseline.json`. `lat.md/validity.md` § *Calibration and performance* presents both as supplying evidence.
- **Fix:** Wire `runCalibrationSweep` into `scripts/calibration-report.ts` or drop the claim; remove or consume `calibrateCatalogRevenue`.

---

## What works (not findings)

- `checkBudget` validates its label and input and returns a correct `pass` bit (probe: `tick` 49 -> true, 51 -> false).
- `measureBudget`/`measureBudgetAsync` warm up and take a median of four `performance.now()` samples.
- `runPerformanceSuite` exercises all six `PERFORMANCE_BUDGETS` labels exactly once.
- `comparePerformanceProfile` requires every `REQUIRED_PROFILE_LABELS` entry exactly once with a baseline, fails parity mismatches, and fails an inflated p95 (probe: `scoring_full` 10,000 ms -> `"scoring_full: p95 10000ms > 750ms"`); an empty profile now fails with seven missing-label errors.
- `--profile`'s exit code includes the comparison, label coverage and parity verdicts.
- `--collect` includes the baseline comparison in `publishable`, and the release workflow runs `--collect`.
- `calibrationAcceptanceGate` is a hard release input through `calibration-report`'s exit code, and V8 fails open acceptance blockers even when a metric claims a pass.
