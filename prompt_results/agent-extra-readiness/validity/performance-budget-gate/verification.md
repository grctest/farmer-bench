# Verification

Re-verified on 2026-12-30 against the current `src/`, `scripts/` and `lat.md/`
tree, with direct runtime probes. Bun 1.5.0.

## Source symbol anchors and live callers

| Anchor | File / symbol | Exported | Live caller chain |
|---|---|---|---|
| `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS` | `performance.ts:42` | yes | `checkBudget` → `measureBudget*` → `runPerformanceSuite` → `runSelfCheck` and `runCollection` |
| `src/farmbench/validity/performance.ts#checkBudget` | `performance.ts:77` | yes | `measureBudget` `:116`, `measureBudgetAsync` `:133`, `runPerformanceSuite` `:172` |
| `src/farmbench/validity/performance.ts#comparePerformanceProfile` | `performance.ts:778` | yes | `performanceProfileGate` `:874` (default branch) → `runSelfCheck`, `runCollection`, `runProfile` |
| `src/farmbench/validity/performance.ts#comparePerformanceProfileStrict` | `performance.ts:798` | yes | `performanceProfileGate` `:874` → `runCollection` (`{strict:true}`), `runProfile` (`{strict:true}`) |
| `src/farmbench/validity/performance.ts#PERFORMANCE_BASELINE` | `performance.ts:678` | yes | `comparePerformanceProfile*`, `performanceBaselineRows`, `runProfile` |
| `src/farmbench/validity/performance.ts#runPerformanceSuite` | `performance.ts:172` | yes | `runSelfCheck` (`validity-gates.ts:382`), `runCollection` (`validity-gates.ts:699`) |
| `src/farmbench/validity/performance.ts#runPerformanceProfile` | `performance.ts:485` | yes | `runSelfCheck` (`:383`), `runCollection` (`:691`), `runProfile` (`:283`) |
| `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` | `calibration.ts:1421` | yes | `buildCalibrationRelease` (`scripts/calibration-report.ts:1369`) |
| `src/farmbench/validity/gates.ts#validityReleaseReport` | `gates.ts:702` | yes | `validity-gates` CLI (`:147`), `runSelfCheck` (`:410`), `runCollection` (`:706`), `evaluatePublicationGate` (`publish-gate.ts:128`), season CLI, evidence |
| `scripts/release.ts#RELEASE_COMMANDS` | `release.ts:119` | — | `runReleaseWorkflow` `:296` |

## Runtime probes executed

1. `runPerformanceSuite()` (`bun -e`): all six `PERFORMANCE_BUDGETS` labels
   exercised; `catalog_load` 306 ms, `tick` **3505 ms** (> 50 ms, fail),
   `observation` 8 ms, `scoring` 1 ms, `dispatch_round` 17 ms,
   `provider_day` 17,261 ms; `suitePass:false`, failure
   `tick: 3505ms > 50ms`.
2. `checkBudget` boundary probe: `tick` 10 ms → pass true; 51 ms → pass false;
   `scoring` 51 ms → pass false.
3. `runPerformanceProfile({samples:3, warmupSamples:1})`: all seven profile
   labels measured; p95 values 1/1/2/2/2/2/19,294 ms against baselines
   250/100/500/2,000/2,000/1,000/120,000 ms; `comparePerformanceProfile` →
   `pass:true`; strict gate → `pass:true`.
4. Breach probe: the same valid profile with `scoring_full.p95Ms = 751` →
   `comparePerformanceProfile` `pass:false`,
   `["scoring_full: p95 751ms > 750ms"]`; strict gate same.
5. `bun run calibration:report -- --evidence-out /tmp/cal.json` → exit 1;
   `acceptanceGate.ok:false`, blockers `market-analyst-accuracy`,
   `market-analyst-bias`; overall 600 blockers.
6. `bun run calibration:report -- --report-only --evidence-out /tmp/calib.json`
   → exit 1, thrown error `--report-only is for console inspection and cannot
   write --evidence-out evidence` (the exact `RELEASE_COMMANDS` combination).
7. Seed-1 dispatcher probe: `createRun({seed:"1"})` +
   `invokeTool(session,"get_validity_status")` returned `ok:true`,
   keys `gateIds`, `strictGateIds`, `schemaRollout`, `authority`,
   `catalogProvenance`, `publicationCommand`; no performance/budget content.
8. `bun run validity:gates -- --self-check`: completed in 19m27s, exit 1.
   `pass:false`, `harnessPass:false`, `releasePublishable:false`;
   `performance.pass:false` with `tick: 3360ms > 50ms` (all other five labels
   passed); `performanceParity.pass:true`; profile p95 values
   1/1/2/3/4/23/16,404 ms across the seven labels; `rulesetParity.pass:true`.
   Reproduction: `bun run validity:gates -- --self-check`.

## `lat.md` references checked

| Reference | Resolved | Notes |
|---|---|---|
| `lat.md/validity.md#Calibration and performance` | yes | budgets/baseline prose; prose vs code drift noted in F-07 |
| `lat.md/validity.md#Performance profile evidence` | yes | profile labels, parity, required labels |
| `lat.md/validity.md#Publication gates` | yes | V1–V13 list; no performance gate present |
| `lat.md/validity.md#Machine-readable acceptance blockers` | yes | calibration blockers and V8 wiring |

## Summary

- Anchors checked: 10; missing: 0; unexported: 0; zero-caller: 0.
- Runtime probes run: 8 (all completed; `--self-check` took 19m27s and exited 1).
- Unresolved `lat.md` anchors: 0.

