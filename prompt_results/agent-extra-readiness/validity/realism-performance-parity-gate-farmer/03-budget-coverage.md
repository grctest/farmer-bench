# Stage 3 - Budget coverage

**Question:** do the performance budgets and p95 baselines cover the realism-heavy labelled
cases, with unlabelled cases skipped rather than invented?

**Short answer:** no. There are two independent authorities. The wall-clock budget table has
no grid/realism label at all, and the p95 baseline table has the grid label but no budget
entry; their only common label is `provider_day`. The only full-year realism measurement in
the repo is unlabelled and is compared against a self-generated baseline, not either
authority.

Probe substitute (operator constraint): committed artifacts `realism/bench/bench.json` and
`realism/baseline/2026-12-01/baseline.perf.json` are cited instead of re-running `--seed 1`.

## Contract read from the docs

- `lat.md/validity.md:19-25` - "performance suites keep hot paths budgeted";
  `PERFORMANCE_BUDGETS` sets budgets; `measureBudget` samples percentiles and
  `comparePerformanceProfile` compares against the committed baseline. Published limits:
  50 ms for a 12-system tick, 25 ms observation, 100 ms dispatch round, 2,000 ms catalog load,
  50 ms scoring, 120,000 ms provider day; baseline p95: scoring 250, phase commit 500,
  archive write/verify 2,000, manifest write 1,000, grid Night close 100, provider day
  120,000; `toleranceMultiplier` 3.
- `lat.md/validity.md:41` - the live 1 m grid Night tick was measured "far above" the nominal
  50 ms tick budget (about two seconds), so 50 ms is "a provisional guardrail rather than an
  achieved time".
- `lat.md/validity.md:57-63` - what a profile records and how it is compared.

## What works

- `performance.ts#PERFORMANCE_BUDGETS` (`:40-55`) names six hot paths with descriptions.
- `#checkBudget` (`:66-82`) rejects an unknown label and non-finite/negative elapsed times,
  and returns the observed value beside the limit.
- `#measureBudget` / `#measureBudgetAsync` (`:91-122`) use `performance.now()`, discard
  warmup, and budget the **median** of four samples rather than one wall-clock reading.
- `#PERFORMANCE_BASELINE` (`:707-720`) publishes p95 expectations for seven profile labels and
  a tolerance; `#REQUIRED_PROFILE_LABELS` (`:722-730`) makes each required label mandatory
  exactly once and requires a baseline entry (`#requiredProfileFailures`, `:738-757`).
- `#comparePerformanceProfile` (`:760-786`) skips a sample with no baseline (documented
  behaviour) and `#performanceBaselineRows` (`:829-860`) marks it `no-baseline`; strict mode
  (`:788-814`) turns that into a failure.
- `summarizeBudgetChecks` (`:135-147`) reports every failed label with its number.

## Label coverage

| Label | Wall budget | p95 baseline | Measured by |
|---|---|---|---|
| `tick` | 50 ms | - | `runPerformanceSuite` |
| `observation` | 25 ms | - | `runPerformanceSuite` |
| `dispatch_round` | 100 ms | - | `runPerformanceSuite` |
| `catalog_load` | 2,000 ms | - | `runPerformanceSuite` |
| `scoring` | 50 ms | - | `runPerformanceSuite` |
| `provider_day` | 120,000 ms | 120,000 ms | both |
| `scoring_full` | - | 250 ms | profile |
| `phase_commit` | - | 500 ms | profile |
| `archive_write` | - | 2,000 ms | profile |
| `archive_verify` | - | 2,000 ms | profile |
| `manifest_write` | - | 1,000 ms | profile |
| `grid_night_close` | **none** | 100 ms | profile |
| full-year realism | **none** | **none** (self-baseline x1.25) | `tick-bench` |

## What is broken or missing

| Id | Finding | Severity |
|---|---|---|
| H-1 | Realism is gated against a self-baseline, not the 50 ms tick budget | High |
| M-1 | The two authorities are disjoint and hand-duplicated | Medium |
| M-7 | p95 equals max at the default sample counts | Medium |
| M-9 | The grid baseline is uncalibrated and times one shard | Medium |
| M-10 | The budget suite is off the release path; provider/dispatch cases are shallow | Medium |
| L-2 | `measureBudget` does two untimed calls, not one warmup | Low |
| I-1 | The 50 ms provisional status is prose only, not data | Info |

### H-1 - the budget is not the gate

`realism/bench/bench.json` records `fullYear.tick.p95 = 6265.164 ms`; the published
`PERFORMANCE_BUDGETS` tick limit is 50 ms. `scripts/bench/check-budgets.ts` compares the
measured p95 only with `baseline.fullYear.tickP95Ms * 1.25` (`:13`, `:101-139`), and the
baseline is generated from the same bench command. The 50 ms limit is never read by that
script. `lat.md/validity.md:41` admits 50 ms is provisional, but `PerformanceBudget` has no
status field, so the code cannot distinguish a provisional limit from an enforced one.

### M-1 - disjoint authorities

`checkBudget('grid_night_close')` throws because the label is absent from
`PERFORMANCE_BUDGETS`; `checkBudget('tick')` works but no baseline entry exists for `tick`.
`REQUIRED_PROFILE_LABELS` is a third hand-maintained copy of the baseline keys. Adding a case
to one list does not update the others, and nothing asserts the sets agree.

### M-7 - p95 is the maximum for the default counts

`percentiles` (`:251-270`) uses index `ceil(0.95*n)-1`: for n=8 (profile default), n=10
(`measureProfile` default) and n=4 (`measureBudget` default) that index is the last element.
A single noisy sample sets p95 despite the comment claiming otherwise.

### M-9 - the grid baseline is not the realism workload

The 100 ms p95 baseline is attached to a 1,024-cell, one-layer sliding-window sum
(`syntheticNightCloseInput`, `:489-508`) timed at one shard. The committed full-year realism
close is 53.639 ms p95 over 161,800 cells. At the x3 tolerance the profile allows about
0.293 ms/cell versus the measured ~0.00033 ms/cell - roughly 880x slack if read per cell. The
multi-shard cost is never timed.

### M-10 - the budget suite cannot block release

`runPerformanceSuite` is called only by `scripts/validity-gates.ts#runSelfCheck` (`:371`);
`RELEASE_COMMANDS` does not run `--self-check`. Its `provider_day` uses
`new ScriptedProvider([])` and its `dispatch_round` includes session creation, so neither
measures what its label claims.

## How to fix

1. One case table with `label`, `maxMs`, `expectedP95Ms`, `required`, `category`,
   `provisional?`; derive `PERFORMANCE_BUDGETS`, `PERFORMANCE_BASELINE` and
   `REQUIRED_PROFILE_LABELS` from it and assert consistency at module load (M-1, I-1).
2. Add `grid_night_close` (and the live full-year case) to the budget table; add baseline
   entries for `tick`, `observation`, `dispatch_round`, `catalog_load`, `scoring` or document
   why the labels are intentionally different (M-1, M-9).
3. In `check-budgets`, fail on the absolute budget as well as x1.25; remove or flag the 50 ms
   number if it is not enforceable (H-1).
4. Raise sample counts to at least 20 or use a trimmed estimator (M-7).
5. Put the budget suite on the release path and measure a real scripted provider day from a
   pre-created session (M-10).
6. Drop the second untimed call in `measureBudget` or document it (L-2).
