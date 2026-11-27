# Findings and fixes — performance-budget-gate farmer

Severity-ranked. Each finding cites a live-caller chain (with caller) or a probe that was actually run. Line numbers refer to the audited tree.

---

## F1 — HIGH — Committed baseline comparator and profiler have no caller

**Finding.** `src/farmbench/validity/performance.ts#comparePerformanceProfile:516-533` and `#PERFORMANCE_BASELINE:500-513` are the entire committed-baseline contract in `lat.md/validity.md#Performance profile evidence`, but neither is invoked by production code. `runPerformanceProfile:335` — the only producer of a `PerformanceProfile` — has no caller anywhere in `src/`, `scripts/` or `tests/`.

**Evidence (caller chain).** Repo-wide grep for `comparePerformanceProfile`: only its definition plus `tests/unit/zz-todo-v3-contracts.test.ts:279,1089` (synthetic `pass:true` and `expectTypeOf`). Grep for `runPerformanceProfile`: only its definition.

**Evidence (probe).** Inline `bun -e` with `scoring_full.p95Ms=751` returned `{"pass":false,"failures":["scoring_full: p95 751ms > 750ms"]}`; no script output contains that string.

**Impact.** A p95 regression against the committed baseline is advisory-only; it cannot reach a decision or an artifact.

**Fix.** In `scripts/validity-gates.ts#runSelfCheck` (after `:208`) and `#runCollection` (around `:369`) call `const profile = await runPerformanceProfile(); const profileCompare = comparePerformanceProfile(profile);`; attach both to the emitted JSON and to evidence. Remove both symbols from `scripts/unused-exports-baseline.json` once called.

**Regression scenarios.** Positive: inject a profile with all p95s at/below `ceil(expected*3)` → new gate passes. Negative: inflate `grid_night_close.p95Ms` to 301 ms (limit 300) → new gate fails and release is blocked with that exact failure string.

---

## F2 — HIGH — No performance signal is an input to `validityReleaseReport`

**Finding.** `gates.ts#ValidityEvidence:151-166` has v1–v10; V10 is ranked-sample sufficiency (`evaluateRankedSample:262-272`), not performance. `validityReleaseReport:250-259` publishes iff those gates pass. `performance.pass` only affects `scripts/validity-gates.ts#runSelfCheck.harnessPass` (`215-221`), which is outside the report.

**Evidence (chain).** `runSelfCheck:209` builds `evidence = collectAutomatedValidityEvidence()` with no performance field; `:213` calls `validityReleaseReport(evidence, ...)`. `--self-check --pretty` probe: `performance.pass=true` while `release.publishable=false` for unrelated missing evidence.

**Impact.** Even a real budget breach cannot flip `publishable`; the agent can only infer failure from process exit.

**Fix.** Add `v11?: {checks: readonly BudgetCheck[]; profileFailures: readonly string[]}`; add `'V11'` to `ValidityGateId`, `GATE_NAMES`, and `evaluateValidityGates` with a fail-closed `evaluatePerformance`. Feed from F1.

**Regression scenarios.** Positive: supply v11 with all checks passing and empty failures → V11 pass. Negative: one `BudgetCheck.pass=false` → V11 fail, `publishable=false`.

---

## F3 — HIGH — Release validity step is red today: committed NAV baseline drifts and evidence is incomplete

**Finding.** `scripts/release.ts#RELEASE_COMMANDS:37-48` includes `--self-check --baseline committed`, but `baselines.ts#COMMITTED_BASELINE_GATE_INPUT:110-133` no longer matches the shipped engine.

**Evidence (probe).** `bun run scripts/validity-gates.ts --self-check --baseline committed` → exit 1; `baselineGate.failures` include `null:1 evidence mismatch (supplied nav=19358948 hash=f7cc8a0e…; recomputed nav=12083605 hash=26d5020f…)`, `cash_out:1 evidence mismatch`, plus heuristic mismatches. `release.publishable=false` (V1–V5/V8 "required evidence was not supplied").

**Impact.** `bun run release` cannot currently reach `ok:true`. A performance regression is masked by this pre-existing blocker, so its marginal effect is unobservable in release.

**Fix.** Recompute and recommit `COMMITTED_BASELINE_GATE_INPUT` (or version it per engine build) and supply V1–V5/V8 evidence to the release step before treating the gate as meaningful. Keep this NAV baseline distinct from `PERFORMANCE_BASELINE`.

**Regression scenarios.** Positive: refreshed baseline + full evidence → `baselineGate.pass=true`, `release.publishable=true`. Negative: alter one committed NAV by one cent → recomputation mismatch, exit 1.

---

## F4 — MEDIUM — Disjoint budget and baseline label vocabularies

**Finding.** `PERFORMANCE_BUDGETS` labels (`performance.ts:33-48`): `tick, observation, dispatch_round, provider_day, catalog_load, scoring`. `PERFORMANCE_BASELINE.expectedP95Ms` labels (`:504-512`): `scoring_full, phase_commit, archive_write, archive_verify, manifest_write, grid_night_close, provider_day`. Only `provider_day` overlaps.

**Evidence (probe).** `checkBudget('phase_commit', 10)` → `RangeError: unknown performance budget: phase_commit`.

**Impact.** Even after F1/F2 wiring, a persistence/archive p95 breach cannot be expressed as a `BudgetCheck`.

**Fix.** Add budget entries for the seven baseline labels derived from their tolerances, or convert `comparePerformanceProfile.failures` into `BudgetCheck`-shaped rows and feed those to V11 directly. Keep one `LABEL → {budget, baselineP95}` registry.

**Regression scenarios.** Positive: `checkBudget('grid_night_close', 99)` returns `pass:true` (limit 100). Negative: `checkBudget('grid_night_close', 101)` returns `pass:false`.

---

## F5 — MEDIUM — `calibrationAcceptanceGate` is report-only

**Finding.** `calibration.ts#calibrationAcceptanceGate` is called only from `scripts/calibration-report.ts#buildCalibrationRelease:1101` (chain → `#runCalibrationReport` → standalone process exit). V8 (`gates.ts#evaluateCalibration:476-497`) consumes `CalibrationMetricEvidence[]`, not the acceptance object; `calibration:report` is absent from `RELEASE_COMMANDS`.

**Evidence (chain).** Grep: sole non-test caller `scripts/calibration-report.ts:1101`; `ValidityEvidence['v8']` shape at `gates.ts:162`; `RELEASE_COMMANDS:30-55` has no calibration step.

**Impact.** A rejected/scoped deviation cannot be shown to block publication through the documented gate.

**Fix.** Extend `ValidityEvidence['v8']` with `acceptanceGate`, carry it through `parseCalibrationEvidence`, fail `evaluateCalibration` when `ok=false`, and add the report command to release.

**Regression scenarios.** Positive: acceptance gate `ok:true` with in-band metrics → V8 pass. Negative: scoped deviation without waiver → acceptance `ok:false` → V8 fail.

---

## F6 — MEDIUM — `runPerformanceProfile` never produces the documented artifact

**Finding.** `lat.md/validity.md:39-41` describes a profile artifact with isolated persistence samples, min/stdev/peak heap and CPU metadata. Those fields exist in source (`performance.ts:210-220,282-301,486-496`), but no caller creates the artifact.

**Evidence (chain).** Repo grep: `runPerformanceProfile` definition only; public facets (`src/farmbench/public/*.ts`) export no performance symbols.

**Impact.** The agent cannot obtain a comparable profile through any public tool or script; the "profile evidence" section is documentation of dead code.

**Fix.** Add `bun run validity:gates -- --profile [--out <path>]` invoking `runPerformanceProfile`, writing a JSON artifact, and comparing it via F1.

**Regression scenarios.** Positive: profile command writes 7 labelled samples with metadata. Negative: an unlabelled case is added → comparator skips it (`comparePerformanceProfile:526`) rather than inventing a budget.

---

## F7 — LOW — Public surface and tests leave the breach path unverified

**Finding.** `src/farmbench/public/ops-validity.ts:1-47` exports no performance helper. `tests/unit/zz-todo-v3-contracts.test.ts:279` only asserts `comparePerformanceProfile(profile).pass === true` for a one-sample synthetic profile; no test covers a populated `failures` array or a blocked gate.

**Evidence (chain + probe).** Public-facet grep + `--self-check --pretty` output has no budget/baseline fields in `evidence` or `release`.

**Impact.** Regressions in the failure path would go unnoticed and the agent cannot query the gate.

**Fix.** Export `performanceBudgetStatus()`/`runPerformanceGates()` publicly; add tests that (a) inflate p95 past `ceil(expected*3)` and assert the exact failure string, and (b) assert a gate flips `publishable` to false under that breach.
