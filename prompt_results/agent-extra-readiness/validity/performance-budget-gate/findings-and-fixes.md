# Findings and fixes

Re-derived on 2026-12-30 from the current tree for
`prompts/extra-prompts/validity/14-performance-budget-gate-farmer.md`.

**Headline:** the budget suite and committed-baseline comparison are live in
`validity:gates --collect` (and therefore in the release wrapper), but they are
not publication gates, the provisional tick budget makes collection red, and
the release workflow throws before reaching them at the calibration step.

| Id | Severity | Finding | Evidence | Fix |
|---|---|---|---|---|
| F-01 | High | **The published tick budget is unachievable and gates collection red.** `PERFORMANCE_BUDGETS` sets `tick` to 50 ms with `provisional: true` (`performance.ts:42–50`), but `checkBudget` and `summarizeBudgetChecks` still treat a miss as failure (`performance.ts:77–95`, `:147–156`). Runtime: `runPerformanceSuite()` measured `tick` at **3505 ms** and returned `pass:false`; `runCollection` folds `performance.pass` into `publishable` (`validity-gates.ts:708–712`), so `validity-gates --collect` and `scripts/release.ts` are red on normal 1 m-grid hardware despite the docs calling it "a bench read, not a gate" (`lat.md/validity.md:41`). | Runtime probe `runPerformanceSuite()` (tick 3505 > 50); `src/farmbench/validity/performance.ts:42`; `scripts/validity-gates.ts:699–712`. | Either (a) honour `provisional`: exclude provisional budgets from `pass`/`publishable` and report them as advisory, or (b) set the tick budget to the measured envelope (e.g. 5,000 ms) and add a matching p95 baseline entry. Do not leave a known-impossible number as a hard gate. |
| F-02 | High | **Release workflow throws at `calibration-report`.** `scripts/release.ts:128–142` passes `--report-only` and `--evidence-out` together; `runCalibrationReport` throws for that combination (`scripts/calibration-report.ts:1497–1505`). Runtime: exact flags → exit 1, no `dist/calibration-evidence.json`, so the next `validity-gates --collect --calibration-evidence` step has no V8 input. Dropping `--report-only` also exits 1 because calibration is blocked, so the workflow still cannot continue. | `scripts/release.ts:137–139`; `scripts/calibration-report.ts:1497–1505`; test asserting the throw `tests/unit/scripts/calibration-report.test.ts:116–124`. Runtime probe: `bun run calibration:report -- --report-only --evidence-out /tmp/cal.json` → exit 1. | Add a report-only mode that prints and writes `--evidence-out` while exiting 0 (let V8 own the verdict), then use it in `release.ts`; or split a dedicated `--evidence-only` flag. Add a regression test that runs the real `RELEASE_COMMANDS` calibration command. |
| F-03 | High | **Performance is not a publication gate.** `validityReleaseReport` evaluates only V1–V13 (`gates.ts:702`) and `evaluatePublicationGate`'s `allowed` has no performance term (`publish-gate.ts:198–207`). A standalone `farmbench publish` can therefore approve a run while `--collect` would report `performance.pass:false` or `performanceParity.pass:false`. | `src/farmbench/validity/gates.ts:361` (`GATE_NAMES`), `:702`; `src/farmbench/validity/publish-gate.ts:198`; `src/farmbench/validity/performance.ts` is never imported by `gates.ts`. | Add a V-numbered performance gate (or a `ValidityEvidence.performance` section consumed by `validityReleaseReport`) carrying `performance.pass` + `performanceParity.failures`, and include it in `evaluatePublicationGate.allowed` and the strict profile. |
| F-04 | Medium | **A performance failure is not named in the release verdict.** Even on the `--collect` path it only makes the step exit 1 and sets `publishable:false`; `runReleaseWorkflow` records `blockedBy: "validity-gates"` (generic) and the collection JSON has no gate id for it. | `scripts/validity-gates.ts:708–712`; `scripts/release.ts:296–316`. | Surface the failures as a named result (e.g. `performance` in the report or `blockedBy: "performance"`) with the failing label and observed/limit ms, so release reasons are actionable. |
| F-05 | Medium | **No agent-facing surface for budgets, baseline, or breach probe.** Seed-1 `get_validity_status` returns only `gateIds`, `strictGateIds`, `schemaRollout`, `authority`, `catalogProvenance`, `publicationCommand` (`tools/registry/observe.ts:385`). No tool or observation exposes any `PERFORMANCE_BUDGETS` or `PERFORMANCE_BASELINE` value; a farmer agent cannot orient on stage 1, and no client route exists. | Runtime seed-1 dispatcher probe (`createRun({seed:"1"})`, `invokeTool(session,"get_validity_status")`): payload has no `performance`/`budget` key. `src/farmbench/tools/registry/observe.ts:385`; registry search. | Add a read-only block (e.g. `get_validity_status.data.performance = { budgets, baseline, gate }`) or a dedicated read-only tool, with unit ms and pass/fail states. Reuse `performanceBaselineRows` for the baseline view. |
| F-06 | Medium | **Budget and baseline label families are disjoint.** `PERFORMANCE_BUDGETS` has 6 labels (`tick`, `observation`, `dispatch_round`, `provider_day`, `catalog_load`, `scoring`); `PERFORMANCE_BASELINE` has 7 (`scoring_full`, `phase_commit`, `archive_write`, `archive_verify`, `manifest_write`, `grid_night_close`, `provider_day`). Only `provider_day` overlaps; `scoring` vs `scoring_full` are different names. | `src/farmbench/validity/performance.ts:42`, `:678`. | Align the two registries on one label vocabulary, or publish an explicit mapping and display both budget and p95 baseline in one table. |
| F-07 | Low | **Documentation contradicts the code in two places.** `lat.md/validity.md:25` says `measureBudget`/`checkBudget` compare with `PERFORMANCE_BASELINE` (they compare with `PERFORMANCE_BUDGETS`); `lat.md/validity.md:41` says the tick measurement is "not a gate" while `runCollection` gates on `performance.pass`. | `lat.md/validity.md:25`, `:41`; `src/farmbench/validity/performance.ts:77–130`; `scripts/validity-gates.ts:699–712`. | Reword: budgets are `PERFORMANCE_BUDGETS`; baseline compare is `PERFORMANCE_BASELINE`; state that `--collect` folds both into `publishable`. |
| F-08 | Low | **`calibrationAcceptanceGate` hides later blockers on an early return.** On `missing-observation`/`incompatible-units` it returns immediately (`calibration.ts:1430–1448`), so `acceptanceGate.blockers` lists only 2 market-analyst bands while the combined report finds 600 blockers (including `waterlogging-onset`). Verdict is correctly blocked. | Runtime calibration report JSON: `acceptanceGate.blockers` length 2, `gate.blockerCount` 600; `src/farmbench/validity/calibration.ts:1421–1478`. | Accumulate all blocker messages before returning; short-circuit only the `ok` decision. |
| F-09 | Info | **Two independent p95 performance gates exist; only one is on the release path.** `scripts/bench/check-budgets.ts` compares `realism/bench/bench.json` against `realism/baseline/*` with multiplier 1.25 and is only in `package.json check`; it is not in `RELEASE_COMMANDS`. | `scripts/bench/check-budgets.ts:1–30`; `scripts/release.ts:119–185`. | State in docs which baseline is authoritative for release, or merge both into one gate. |

## What passed (no finding)

- The suspected "performance only runs under `--self-check`" seam is stale:
  `runPerformanceSuite` and `performanceProfileGate` also run in
  `runCollection` (`scripts/validity-gates.ts:691–699`), which is in
  `RELEASE_COMMANDS`.
- `checkBudget`, `summarizeBudgetChecks`, `PERFORMANCE_BASELINE`,
  `comparePerformanceProfile`, `comparePerformanceProfileStrict`,
  `performanceProfileGate` and `calibrationAcceptanceGate` all have live
  callers (no zero-caller helper).
- `checkBudget`'s median comparison is correct (`51 > 50 → pass:false`).
- `comparePerformanceProfile` correctly fails an inflated p95 (751 > 750).
- `runProfile` includes `comparison.pass` in its exit code, so `--profile` exits
  non-zero on a breach (the E2E claim that it exits 0 is stale).
- The profile exercises all 7 required labels and compares p95 against the
  baseline; the measured profile on this machine was all-within.

## Regression tests to add

- `tests/unit/validity/performance.test.ts` — a provisional budget miss must
  either fail the intentional gate or be excluded per the chosen F-01 policy;
  assert the chosen behaviour explicitly.
- `tests/unit/scripts/calibration-report.test.ts` — the real `RELEASE_COMMANDS`
  calibration command must exit 0 and write the V8 artifact (F-02).
- `tests/unit/validity/` — `evaluatePublicationGate` must deny when a supplied
  performance result has `pass:false` (F-03).
- `tests/unit/validity/performance.test.ts` — assert every budget label has a
  baseline mapping or documented exclusion (F-06).

