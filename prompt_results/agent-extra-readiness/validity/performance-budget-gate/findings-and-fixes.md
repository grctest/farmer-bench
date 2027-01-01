# Findings and fixes

Re-derived on 2026-12-30 from the current tree for
`prompts/extra-prompts/validity/14-performance-budget-gate-farmer.md`.

**Headline:** the original audit found that the budget suite and
committed-baseline comparison were live in `validity:gates --collect` but not
publication gates, that the provisional tick budget made collection red, and
that the release workflow threw at the calibration step. All nine findings are
now resolved in the current tree; see the Implementation status section below
for the per-finding files, symbols and evidence.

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


## Implementation status

Refreshed on 2027-01-01 against the current tree. Every finding below is
resolved in source with a live caller and no weakening of any guard; F-03 also
gained a direct publication-gate regression test
(`tests/unit/validity/performance-publication.test.ts`).

| Id | Severity | Status | Files / symbols | Evidence |
|---|---|---|---|---|
| F-01 | High | Resolved (provisional budgets are advisory) | `src/farmbench/validity/performance.ts#summarizeBudgetChecks` (`:142–156`), `#runPerformanceSuite` (`:214`); `scripts/validity-gates.ts` (`:445`, `:744`) | `summarizeBudgetChecks` splits enforced and provisional checks: `pass` is `enforced.every(pass)` and exceeded provisional budgets are carried in `advisoryFailures`. The collection evidence records `suiteAdvisoryFailures`, so the 50 ms tick guardrail stays visible without failing `publishable`. Non-provisional misses still fail. Test: `tests/unit/validity/performance.test.ts` "a provisional budget miss is advisory and a measured miss fails". |
| F-02 | High | Resolved (`--evidence-only` release command) | `scripts/calibration-report.ts` (`:637`, `:646–647`, `:714`); `scripts/release.ts:146` (`RELEASE_COMMANDS` calibration step) | `release.ts` now passes `--evidence-only --evidence-out dist/calibration-evidence.json`; the flag writes the V8 artifact and still emits a blocked verdict without throwing. `--report-only` keeps its documented refusal to write evidence. Tests: `tests/unit/scripts/calibration-report.test.ts` "the release workflow calibration command emits evidence and gates", "evidence-only requires --evidence-out and still emits a blocked verdict". |
| F-03 | High | Resolved (performance is a publication gate) | `src/farmbench/validity/gates.ts#performanceEvidenceValid` (`:367`), `#evaluatePerformanceEvidence` (`:850–886`), `#validityReleaseReport` (`:889–916`); `src/farmbench/validity/publish-gate.ts` (`:242–258`, `:310–312`) | `ValidityEvidence.performance` is validated (malformed rows fail closed), evaluated into `report.performance`, and folded into `publishable` (`suitePass && profilePass && failures.length === 0`); the strict profile requires the section. `evaluatePublicationGate` adds `!performanceFailed` to `allowed` and echoes a valid `performance` block. Tests: `tests/unit/validity/performance.test.ts` "a failing performance section blocks the release report", "a passing performance section with inconsistent failures fails closed"; new `tests/unit/validity/performance-publication.test.ts` covers the `evaluatePublicationGate` path directly. |
| F-04 | Medium | Resolved (release names the breach) | `scripts/release.ts` (`:72–78`, `:333–359`, `:427–458`) | `readCollectionPerformance` reads `performance`/`performanceParity` from the collection JSON; a breach sets `blockedBy: 'performance'` and carries `performance: { pass, failures }` in the release result. Test: `tests/unit/scripts/security-release.test.ts` "release workflow names a performance breach instead of validity-gates". |
| F-05 | Medium | Resolved (agent-facing block) | `src/farmbench/tools/registry/observe.ts` (`:1154–1198`) | `get_validity_status.data.performance` publishes `budgets` (with `provisional`/`enforced`), `baseline` (`expectedP95Ms`, `limitMs`, tolerance), `labelAlignment`, and `policy`. Test: `tests/unit/tools/registry-inventory.test.ts` "get_validity_status publishes performance budgets and baseline policy". |
| F-06 | Medium | Resolved (explicit label alignment) | `src/farmbench/validity/performance-policy.ts#PERFORMANCE_LABEL_ALIGNMENT` (`:77`), `#performanceLabelAlignmentProblems` (`:132`); re-exported in `observe.ts:1183` | Every runtime budget label and every committed baseline label has exactly one alignment row (or an explicit documented `null` side), and `performanceLabelAlignmentProblems` rejects unaligned/duplicate/unknown rows. Test: `tests/unit/validity/performance.test.ts` "every budget and baseline label has an explicit alignment row". |
| F-07 | Low | Resolved (docs match code) | `lat.md/validity.md` (`:25`, `:43`) | The prose now states budgets compare against `PERFORMANCE_BUDGETS`, the p95 baseline is `PERFORMANCE_BASELINE`, provisional budgets are advisory, non-provisional budget and p95 parity failures fold into `publishable` and the publication gate, and `get_validity_status` publishes both label families. |
| F-08 | Low | Resolved (all blockers accumulated) | `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` (`:1446–1487`) | Evidence blockers, unreviewed documented deviations and open registry blockers are accumulated before the verdict; no early return hides later blockers. Test: `tests/unit/validity/calibration.test.ts` (`:79–89`) asserts the combined blocker list. |
| F-09 | Info | Resolved (ownership documented) | `lat.md/validity.md:43` | The docs state that `scripts/bench/check-budgets.ts` compares the realism bench p95 against `realism/baseline/*` in the local `bun run check` pipeline only, and that the committed `PERFORMANCE_BASELINE` p95 gate is the authoritative release gate. |
