# Verification

Re-verified on 2027-01-01 against the current `src/`, `scripts/`, `tests/` and
`lat.md/` tree with narrow checks only (no full suite, no golden regen). Bun
1.5.0.

## Commands run in this pass

| Command | Result |
|---|---|
| `bun test tests/unit/validity/performance.test.ts tests/unit/scripts/calibration-report.test.ts tests/unit/scripts/security-release.test.ts` | **pass** — 21 tests pass, 0 fail, 110 expect() calls (~59 s) |
| `bun test tests/unit/validity/performance-publication.test.ts` | **pass** — 2 tests pass, 0 fail, 11 expect() calls (~4.4 s) |
| `bun test tests/unit/validity/calibration.test.ts` | **pass** — 10 tests pass, 0 fail, 92 expect() calls (~3.4 s) |
| `bun test tests/unit/tools/registry-inventory.test.ts` | **partial** — 7 pass, 1 fail in the pre-existing "agent tool set is exactly the canonical union" inventory assertion (17 unrelated tools missing); the performance-orientation test passes |
| `bun run calibration:report -- --evidence-only --evidence-out /tmp/perf-cal-evidence.json` | **pass** — exit 0, 31,352-byte V8 artifact written |
| `bunx biome check` on 11 touched source/test files | **pass** — exit 0, 4 warnings (noConsole in test fixtures, pre-existing optional-chain); touched files formatted |
| `bun run lat-coverage` | **fails with pre-existing repo condition** — 16 duplicate `@lat` targets in unrelated sources (e.g. `engine/crop-completion-harvest.ts`, `validity/nightly-harness.ts`), 43 unanchored, 20 unreferenced. None of the performance/validity files touched here are reported. |
| `lat check` | **fails with pre-existing repo condition** — 308 repo-wide errors; the three `performance.ts#PERFORMANCE_BUDGETS`/`REQUIRED_PROFILE_LABELS` anchors were moved to `performance-policy.ts` and no longer report; remaining `lat.md/validity.md:11` `ValidityGateId` re-export link is pre-existing |

The new regression test is
`tests/unit/validity/performance-publication.test.ts` (F-03): it drives
`evaluatePublicationGate` with a persisted failing `performance` section
(asserting `allowed:false`, `publishable:false`, and the exact
`performance failed: …` reason plus the echoed `performance` block) and with a
passing section alone (asserting publication still requires the other gates).

## Source symbol anchors and live callers

| Anchor | File / symbol | Exported | Live caller chain |
|---|---|---|---|
| `src/farmbench/validity/performance-policy.ts#PERFORMANCE_BUDGETS` | `performance-policy.ts:15` | yes | `checkBudget` → `runPerformanceSuite` → `runSelfCheck`, `runCollection`; `observe.ts` (`get_validity_status`) |
| `src/farmbench/validity/performance-policy.ts#PERFORMANCE_LABEL_ALIGNMENT` | `performance-policy.ts:77` | yes | `performanceLabelAlignmentProblems`, `observe.ts:1183` |
| `src/farmbench/validity/performance-policy.ts#performanceLabelAlignmentProblems` | `performance-policy.ts:132` | yes | `tests/unit/validity/performance.test.ts` |
| `src/farmbench/validity/performance.ts#summarizeBudgetChecks` | `performance.ts:142` | yes | `runPerformanceSuite` (`:209`) → `validity-gates.ts` (`:445`, `:744`) carries `advisoryFailures` |
| `src/farmbench/validity/gates.ts#performanceEvidenceValid` | `gates.ts:367` | yes | `evaluatePerformanceEvidence` (`:859`), `publish-gate.ts` (`:310`) |
| `src/farmbench/validity/gates.ts#evaluatePerformanceEvidence` | `gates.ts:850` | local | `validityReleaseReport` (`:902`) |
| `src/farmbench/validity/gates.ts#validityReleaseReport` | `gates.ts:889` | yes | `validity-gates` CLI, `runSelfCheck`, `runCollection`, `evaluatePublicationGate` (`publish-gate.ts:128`) |
| `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` | `publish-gate.ts:243–258`, `:310–312` | yes | `farmbench publish`, `runCli`, tests |
| `scripts/calibration-report.ts#--evidence-only` | `calibration-report.ts:637`, `:646–647`, `:714` | — | `scripts/release.ts:146` (`RELEASE_COMMANDS`) |
| `scripts/release.ts#readCollectionPerformance` | `release.ts:427–458`, `:333–359` | local | `runReleaseWorkflow` → `blockedBy: 'performance'` |
| `src/farmbench/tools/registry/observe.ts#get_validity_status` | `observe.ts:1154–1198` | tool | dispatcher `invokeTool` |
| `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` | `calibration.ts:1446–1487` | yes | `buildCalibrationRelease` (`scripts/calibration-report.ts`) |

## Findings verified

- **F-01** — `summarizeBudgetChecks` (`performance.ts:142–156`) excludes
  provisional budgets from `pass` and reports them in `advisoryFailures`;
  `runPerformanceSuite` (`:214`) returns it; `validity-gates.ts` (`:445`,
  `:744`) persists `suiteAdvisoryFailures`. Test: "a provisional budget miss is
  advisory and a measured miss fails" (5,000 ms tick advisory `pass:true`;
  26 ms observation enforced `pass:false`).
- **F-02** — `scripts/release.ts:146` uses `--evidence-only --evidence-out`;
  `calibration-report.ts:637/646/714` writes the artifact and exits 0 on a
  blocked calibration. Test: calibration-report "the release workflow
  calibration command emits evidence and gates".
- **F-03** — `gates.ts:889–916` and `publish-gate.ts:242–258` consume the
  `performance` section; `evaluatePublicationGate` denies. Tests:
  `performance.test.ts` (release report) and
  `performance-publication.test.ts` (publication gate).
- **F-04** — `release.ts:333–359`, `:427–458`; test:
  `security-release.test.ts` "release workflow names a performance breach
  instead of validity-gates".
- **F-05** — `observe.ts:1154–1198` publishes budgets, baseline, alignment and
  policy; test: `registry-inventory.test.ts` "get_validity_status publishes
  performance budgets and baseline policy".
- **F-06** — `performance-policy.ts:77`, `:132`; test: "every budget and
  baseline label has an explicit alignment row".
- **F-07** — `lat.md/validity.md:25` (budgets vs baseline wording) and `:43`
  (advisory provisional, publication fold-in, `get_validity_status` publication).
- **F-08** — `calibration.ts:1446–1487`; test: `calibration.test.ts:79–89`.
- **F-09** — `lat.md/validity.md:43` names the realism bench p95 check as local
  only and `PERFORMANCE_BASELINE` as the release authority.

## `lat.md` references checked

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/validity.md#Calibration and performance` | yes | budgets/baseline prose aligned with code (F-07) |
| `lat.md/validity.md#Performance profile evidence` | yes | profile labels, parity, required labels |
| `lat.md/validity.md#Publication gates` | yes | V1–V13 list and the performance evidence section |
| `lat.md/validity.md#Machine-readable acceptance blockers` | yes | calibration blockers and V8 wiring |

## Summary

- Findings: 9/9 resolved in source; 1 new regression test file added for the
  publication-gate path (F-03).
- Narrow test commands: targeted performance/calibration/release/registry
  checks pass (21 + 2 + 1 tests); the full `registry-inventory.test.ts` file
  has one pre-existing unrelated failure (canonical tool union), while its
  performance test passes.
- Biome: 0 errors on all touched files.
- `lat-coverage`/`lat check`: pre-existing repo-wide errors remain elsewhere;
  no anchor errors reported for the performance/validity changes in this report.
