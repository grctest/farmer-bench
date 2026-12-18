# Stage 4 - Baseline compare

**Question:** does `comparePerformanceProfile` compare p95 against `PERFORMANCE_BASELINE` tolerances?

## Trace

`src/farmbench/validity/performance.ts#PERFORMANCE_BASELINE` (lines 707-720) is a committed in-code baseline:

```
label: 'local-reference-v1', toleranceMultiplier: 3,
expectedP95Ms: { scoring_full 250, phase_commit 500, archive_write 2000,
  archive_verify 2000, manifest_write 1000, grid_night_close 100,
  provider_day 120000 }
```

`src/farmbench/validity/performance.ts#comparePerformanceProfile` (lines 760-786):

1. `requiredProfileFailures` (lines 738-757) requires every `REQUIRED_PROFILE_LABELS` entry (`scoring_full`, `grid_night_close`, `phase_commit`, `archive_write`, `archive_verify`, `manifest_write`, `provider_day`) to appear exactly once and to carry a baseline entry.
2. Every parity entry must have `pass === true` (shard-count sync/sharded identity).
3. For labels with a baseline, `limit = ceil(expected * toleranceMultiplier)` and `p95Ms > limit` appends `"<label>: p95 <n>ms > <limit>ms"`.

`comparePerformanceProfileStrict` (lines 788-814) additionally fails any measured label missing from the baseline. `performanceBaselineRows` (lines 829-860) renders the same math per label.

Live callers:

- `comparePerformanceProfile` -> `scripts/validity-gates.ts#runSelfCheck` (line 373) -> `main(--self-check)`.
- `comparePerformanceProfile` -> `scripts/validity-gates.ts#runCollection` (line 680) -> `RELEASE_COMMANDS` step `validity-gates` in `scripts/release.ts` (lines 140-157). **This is a real release-path caller.**
- `comparePerformanceProfileStrict` -> `scripts/validity-gates.ts#runProfile` (line 285) -> `main(--profile)`.

## What works

- The baseline is committed in code, not an untracked artifact, so it is reproducible.
- A required label that is missing, duplicated, or absent from the baseline fails rather than passing vacuously (verified by probe in stage 5: an empty profile returns seven failures).
- A parity mismatch fails, and `runProfile`'s exit code now includes `comparison.pass`, `labelCoverage.pass` and `parityView.pass` (`scripts/validity-gates.ts#runProfile`, lines 324/332) - the earlier "prints breach but exits 0" shape is no longer present.
- `runCollection` folds the comparison into `publishable` (lines 686-687), and the release workflow stops when `--collect` exits non-zero (`scripts/release.ts#runReleaseWorkflow`, lines 291-302). A baseline breach in the release wrapper is therefore a blocked release.

## What is broken/missing

**M-2 (Medium): the budget and baseline registries barely overlap.** `PERFORMANCE_BUDGETS` has `tick`, `observation`, `dispatch_round`, `provider_day`, `catalog_load`, `scoring`; `PERFORMANCE_BASELINE.expectedP95Ms` has `scoring_full`, `phase_commit`, `archive_write`, `archive_verify`, `manifest_write`, `grid_night_close`, `provider_day`. Only `provider_day` is shared. The hottest path (`tick`) has a budget but no baseline; four persistence labels have baselines but no budget. A change can pass one registry and fail the other with no reconciliation.

**M-3 (Medium): the grid baseline is measured on a toy raster.** `runPerformanceProfile` builds `syntheticNightCloseInput(cells = 1_024)` (lines 489-508) for `grid_night_close`, while a live field is ~161,800 cells (`realism/bench/bench.json`, `fullYear.cells: 161800`). The parity check is meaningful for determinism, but the 100 ms p95 baseline says nothing about a real field's Night close.

**L-7 (Low): the gating path is the non-strict comparison.** `runCollection` uses `comparePerformanceProfile`; a measured label with no baseline entry is silently `continue`d (line 779). Only `--profile` uses the strict variant. Required labels are covered in both, so the exposure is limited to optional/extra labels.

## Fix

- M-2: define one label registry (e.g. `PROFILE_LABELS`) used by both `PERFORMANCE_BUDGETS` and `PERFORMANCE_BASELINE`, and assert coverage at module load.
- M-3: measure `grid_night_close` on a real field-sized raster (or the live `GridWorld`) instead of 1,024 synthetic cells.
- L-7: use `comparePerformanceProfileStrict` in `runCollection` as well.
