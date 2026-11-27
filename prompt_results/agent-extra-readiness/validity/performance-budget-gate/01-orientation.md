# Stage 1 — Orientation

**Question.** Reading the calibration/performance and profile docs, does the agent see the budgets and committed baseline?

## What the design docs promise

- `lat.md/validity.md#Calibration and performance`: "performance suites keep hot paths budgeted"; `PERFORMANCE_BUDGETS` sets budgets for tick, observation, dispatch and related hot paths; `measureProfile` samples percentiles and `comparePerformanceProfile` compares against the committed baseline; `measureBudget`/`checkBudget` compare warmup/median samples with `PERFORMANCE_BASELINE`.
- `lat.md/validity.md#Performance profile evidence`: `runPerformanceProfile` "commits each persistence sample against a fresh store", reports p50/p95/max, CPU/heap and machine metadata.
- `lat.md/validity.md#Publication gates`: nine gates V1–V9 decide publish/no-publish; `validityReleaseReport` "turns results into a publish/no-publish decision".
- `lat.md/validity-evidence.md#Baselines` and `#Coverage and methodology` repeat the evidence-first claim.

The documented contract is therefore: budgets + committed baseline comparison → a release-blocking decision.

## What is actually exposed

- `src/farmbench/public/ops-validity.ts` (re-exported by `src/farmbench/index.ts`) publishes `validityReleaseReport`, `evaluateValidityGates`, `collectAutomatedValidityEvidence`, `parseCalibrationEvidence`, etc. It exports **nothing** from `src/farmbench/validity/performance.ts` and no `calibrationAcceptanceGate`.
- A live-caller grep over `src/` and `scripts/` found no import of `PERFORMANCE_BUDGETS`, `PERFORMANCE_BASELINE`, `checkBudget`, `comparePerformanceProfile`, `runPerformanceProfile`, or `calibrationAcceptanceGate` from any public barrel, CLI command, or dispatcher tool.
- `--seed 1` public-surface probe: `createRun({seed:'1'}) → createSession → invokeTool('get_observation')` returned an `ok:true` envelope with keys `ok,status,code,data,stateHash,navCents,roundsUsed,roundsLeft,phaseClosing,availableTools`. No budget, baseline, or gate status appears in the observation.
- The budgets/baseline are only discoverable by reading `lat.md` prose or source constants. `bun run validity:gates -- --self-check` prints a `performance` section, but that section contains only `runPerformanceSuite` budget checks — never the committed baseline.

## Broken / missing for an agent

1. The agent cannot inspect `PERFORMANCE_BUDGETS` or `PERFORMANCE_BASELINE` through any public tool or CLI command; the facts exist only in docs/source.
2. Orientation is misleading: the docs promise a gating pipeline that the runtime does not implement (see stages 4, 7, 8).

## Fix

- Export a read-only performance status helper from `src/farmbench/public/ops-validity.ts`, e.g. `performanceBudgetStatus()` returning `{budgets: PERFORMANCE_BUDGETS, baseline: PERFORMANCE_BASELINE, lastProfileCompare: ...}`.
- Add the same data to the agent observation surface (`buildObservation` / a `get_performance_budget` registered tool) so a farmer can actually see the budget and committed baseline at orientation time.
- Reconcile `lat.md/validity.md#Calibration and performance` with reality at the same time: state explicitly whether baselines gate until the wiring fix in `findings-and-fixes.md` lands.
