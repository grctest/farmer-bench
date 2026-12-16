# Stage 2 - Measure

## Are `PERFORMANCE_BUDGETS` labels exercised?

**Only under `--self-check` and bench scripts (source-verified).**

`runPerformanceSuite` (performance.ts:160-198) exercises all six budget labels:

- `catalog_load` - `measureBudgetAsync('catalog_load', loadCatalogBundle)`
- `tick` - one `endPhase` on a run built outside the timing window
- `observation` - `buildObservation(run.state)`
- `scoring` - `scoreFarmRun(run.state, run.state)`
- `dispatch_round` - one `get_observation` call through a fresh session
- `provider_day` - `runProviderDay` with an empty `ScriptedProvider`

Callers: `scripts/validity-gates.ts#runSelfCheck` (370) and
`scripts/bench/check-budgets.ts` (`lat.md/scripts-and-tooling.md#Bench and
docs`). `--collect` does not call it; `--profile` calls `runPerformanceProfile`,
which measures different labels (`scoring_full`, `grid_night_close`,
`phase_commit`, `archive_write`, `archive_verify`, `manifest_write`,
`provider_day`).

## Fixed seed

The suite uses seed `'performance'` for the run and a scripted provider, so it
is deterministic in content though wall-clock timing varies by machine.
