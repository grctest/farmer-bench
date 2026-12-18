# Stage 1 - Orientation

**Question:** does the agent (or operator) see the budgets and the committed baseline?

## What the docs promise

- `lat.md/validity.md` § *Calibration and performance*: `PERFORMANCE_BUDGETS` sets budgets for tick, observation, dispatch and related hot paths; `comparePerformanceProfile` compares against the committed baseline.
- `lat.md/validity.md` § *Performance profile evidence*: `runPerformanceProfile` pins platform/CPU/load metadata and `comparePerformanceProfile` judges p95 against the committed baseline.
- `lat.md/scripts-and-tooling.md` § *Calibration and release*: the release workflow runs `validity:gates --collect`, the publication gate, the nightly gate, reference-year, golden, CLI help and a smoke run.

## What actually exists

| Readout | Where | Reachable by a playing agent? |
| --- | --- | --- |
| `PERFORMANCE_BUDGETS` | `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS` | No tool or observation exports it |
| `PERFORMANCE_BASELINE` | `src/farmbench/validity/performance.ts#PERFORMANCE_BASELINE` | No |
| Profile JSON | `scripts/validity-gates.ts#runProfile` (`--profile`) | No - repo script only |
| Self-check JSON | `scripts/validity-gates.ts#runSelfCheck` (`--self-check`) | No - repo script only |
| Collection JSON | `scripts/validity-gates.ts#runCollection` (`--collect`) | No - repo script only |
| Dashboard perf panel | none: `src/_astro/src/game/release-evidence.ts#NOT_PUBLISHED_RELEASE_EVIDENCE` has no performance row, and no `/api` route serves `performance.ts` | No |

The performance module is not even part of the public API: `rg performance src/farmbench/public/*.ts` returns nothing, so `PERFORMANCE_BUDGETS` and `PERFORMANCE_BASELINE` are internal to the repo. The only way to read them is source or the script JSON.

## What works

- The budgets and the baseline are explicit, typed constants with descriptions, so a reader of the source can see exactly what is budgeted.
- `--profile` prints a per-label table (`performanceBaselineRows`) with p50, p95, baseline, limit, delta and `within|exceeded|no-baseline`.
- `--self-check` and `--collect` embed the full `performanceProfile` and the `comparePerformanceProfile` `failures` array in their JSON output.

## What is broken/missing for an agent

**M-8 (Medium): no agent- or operator-facing surface.** An agent playing a 365-day season through the tool registry cannot see any budget, baseline or profile value; the dashboard release panel has no performance row either. The only consumers are repo scripts run by a developer. The prompt's stage-1 expectation ("does the agent see the budgets and committed baseline?") is therefore answered **no** - the information exists only as source constants and CLI JSON.

**L-6 (Low): the profile artifact cannot be pinned.** `PerformanceProfile.generatedAt` is `new Date().toISOString()` (`src/farmbench/validity/performance.ts#runPerformanceProfile`, return block), and `--profile` hashes the whole payload including it (`scripts/validity-gates.ts#runProfile`, `canonicalHash(payload)`). Every run produces a different artifact hash, so an operator cannot compare profiles by artifact hash across runs; only the sample rows are stable.

## Fix

- Publish a read-only `get_validity_status` (or extend `get_observation`) with the budget table, baseline labels/limits and the latest parity verdict, sourced from `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS` / `#PERFORMANCE_BASELINE` - do not copy the numbers.
- Add a performance row to `src/_astro/src/game/release-evidence.ts` and a `/api` route if the values are to be shown in the dashboard.
- For L-6, either omit `generatedAt` from the hashed payload or expose a `profileHash` over `samples` only, so a profile can be committed and compared.
