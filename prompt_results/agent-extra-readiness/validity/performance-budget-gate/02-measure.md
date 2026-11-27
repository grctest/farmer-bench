# Stage 2 — Measure

Intent: run the performance suite on a fixed-seed season and exercise every `PERFORMANCE_BUDGETS` label.

## Live caller chain (source-verified)

`scripts/release.ts#RELEASE_COMMANDS:37-48` → `bun run validity:gates -- --self-check --baseline committed` → `scripts/validity-gates.ts#main:78-84` → `#runSelfCheck:208` `await runPerformanceSuite()` → `performance.ts#runPerformanceSuite:153-191` → `measureBudget`/`measureBudgetAsync:84-115` → `checkBudget:59-75` → `summarizeBudgetChecks:128-140`.

`runPerformanceSuite` measures `catalog_load`, `tick`, `observation`, `scoring`, `dispatch_round` (one `get_observation` through `createSession`/`invokeTool`) and `provider_day` (scripted provider, no live model). Seeds are fixed literals `'performance'` (`performance.ts:162`) and a fresh session per sample; no model provider is invoked.

## Evidence matrix

| Check | Class | Observation |
|---|---|---|
| All six labels fired | runtime-probed | `bun run scripts/validity-gates.ts --self-check --pretty` printed six `checks` rows with labels `catalog_load,tick,observation,scoring,dispatch_round,provider_day`; all `pass:true`. |
| Suite pass feeds release script | source-verified | `validity-gates.ts#runSelfCheck:215-221` `harnessPass` includes `performance.pass`; `:238-242` `pass = harnessPass && release.publishable && verifiersSatisfied && baselineGate.pass`; `main:83` returns 1 when `pass` false. |
| Grid/persistence labels exercised | source-verified (negative) | `PERFORMANCE_BUDGETS:33-48` has no `grid_night_close`, `phase_commit`, `archive_write`, `archive_verify` or `manifest_write`. Those exist only in `runPerformanceProfile`'s 7-label suite (`:357-481`). |

## Verdict
**Works:** the budget suite is live, fixed-seed, and wired into the release step's exit code.
**Broken:** the release-visible suite does not cover the realism-heavy grid case or persistence/archive cases the docs highlight; those labels are measured only by `runPerformanceProfile`, which no caller invokes.

## Fix
Add `grid_night_close`, `phase_commit`, `archive_write`, `archive_verify` and `manifest_write` entries to `PERFORMANCE_BUDGETS` (derived from `PERFORMANCE_BASELINE` tolerances) and have `runPerformanceSuite` call `runPerformanceProfile`, folding profile checks into `harnessPass`.
