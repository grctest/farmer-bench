# Stage 3 — Budget coverage

Intent: do budgets and p95 baselines cover the realism-heavy labelled cases, with unlabelled cases skipped rather than invented?

## Source trace (source-verified)

- `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS:33-48` — 6 labels: `tick, observation, dispatch_round, provider_day, catalog_load, scoring`. **No grid label.**
- `#PERFORMANCE_BASELINE:500-513` — 7 labels including `grid_night_close:100`, `phase_commit:500`, `archive_write/verify:2000`, `manifest_write:1000`.
- `#runPerformanceProfile:335-497` — measures all 7 baseline labels and checks parity, but has no caller (repo grep).
- `#comparePerformanceProfile:516-533` — skips labels absent from the baseline (`if (expected === undefined) continue`, `:526`) rather than inventing a budget; correct behavior, but uncalled.
- `scripts/validity-gates.ts#runSelfCheck:208` calls only `runPerformanceSuite` (6 labels); release uses this step (`release.ts:37-48`).

## Probes actually run (runtime-probed)

- `--self-check --pretty`: exactly 6 budget checks, no `grid_night_close`.
- `checkBudget('grid_night_close', 10)` → `RangeError: unknown performance budget: grid_night_close`.

## Verdict
**Broken coverage.** The one realism-heavy case named in `lat.md/validity.md:41` is measured only by an uncalled profiler, and the live budget vocabulary cannot even express it. Unlabelled-case skipping is implemented correctly in the comparator but is unobservable.

## Fix
Add `grid_night_close` (and the persistence labels) to `PERFORMANCE_BUDGETS`, call `runPerformanceProfile` from `runSelfCheck`, and keep `comparePerformanceProfile`'s skip behavior for genuinely new labels.
