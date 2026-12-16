# Stage 3 - Budget coverage

## Do budgets and p95 baselines cover the realism-heavy labelled cases, skipping unlabelled ones rather than inventing them?

**The baseline covers the labelled realism case; unlabelled cases are skipped
(source-verified).**

- `PERFORMANCE_BUDGETS` (performance.ts:40-55) covers tick, observation,
  dispatch_round, provider_day, catalog_load, scoring - the 1 m grid tick is
  measured through the normal `endPhase` path.
- `PERFORMANCE_BASELINE.expectedP95Ms` (707-720) covers:
  `scoring_full`, `phase_commit`, `archive_write`, `archive_verify`,
  `manifest_write`, `grid_night_close` (100 ms), `provider_day`.
- `REQUIRED_PROFILE_LABELS` (722-730) is the same seven labels, and
  `runProfile` publishes `labelCoverage` = expected/present/missing and fails on
  any missing label (validity-gates.ts:284-309).
- `comparePerformanceProfile` skips a sample whose label is not in the baseline
  (`continue`, performance.ts:753-757) - it never invents a baseline. Strict
  mode fails it instead (781-785).

## Realism-heavy cases

`grid_night_close` is the only explicitly realism-labelled profile case, and
its `parity` rows come from the 1/2/4/8 shard comparison. The live grid tick
(`applyGridTickToState`) is exercised by the `tick` budget and `phase_commit`
through `endPhase`.

## Gap

Because release uses the non-strict comparison, a new or renamed realism label
would be silently uncovered. `labelCoverage` (which catches it) runs only in
`--profile`.
