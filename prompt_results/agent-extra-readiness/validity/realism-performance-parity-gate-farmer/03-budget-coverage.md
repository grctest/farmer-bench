# 03 — Budget coverage

## Contract

- `lat.md/validity.md#Calibration and performance` publishes the budget labels and limits: `tick` 50 ms (12-system tick), `observation` 25 ms, `dispatch_round` 100 ms, `provider_day` 120,000 ms, `catalog_load` 2,000 ms, `scoring` 50 ms. It also says `tick` is provisional because the live 1 m-grid Night tick measured around two seconds.
- `lat.md/validity.md#Performance profile evidence` publishes the committed p95 baseline labels: `scoring_full` 250 ms, `phase_commit` 500 ms, `archive_write` 2,000 ms, `archive_verify` 2,000 ms, `manifest_write` 1,000 ms, `grid_night_close` 100 ms, `provider_day` 120,000 ms, with `toleranceMultiplier` 3.
- The same section says every `REQUIRED_PROFILE_LABELS` entry must be measured exactly once and carry a baseline entry; a label with no committed expected p95 is skipped for optional cases.

## Code path and implementation

- `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS` (`performance.ts:42-72`) and `checkBudget` (`77-93`) are the wall-clock budget authority; `measureBudget` (`103-117`) uses one warmup and the median of four samples.
- `runPerformanceSuite` (`172-218`) builds one run from seed `performance` and budgets catalog load, `endPhase` as `tick`, observation, scoring, a dispatcher read, and a full scripted provider day.
- `PERFORMANCE_BASELINE` (`678-691`) and `REQUIRED_PROFILE_LABELS` (`693-701`) are the profile p95 authority. `runPerformanceProfile` (`485-669`) produces `scoring_full`, `grid_night_close`, `phase_commit`, `archive_write`, `archive_verify`, `manifest_write`, `provider_day`.
- The `grid_night_close` sample uses `syntheticNightCloseInput()` (`459-476`): default 1,024 cells, one layer, 128-head herd. The live seed-1 field is `widthCells 200 x heightCells 809 = 161,800 cells`, and `LAYER_NAMES` has 18 layers.
- A separate full-year gate exists in `scripts/bench/check-budgets.ts` (p95 tolerance 1.25) driven by `scripts/bench/tick-bench.ts --year`; its committed baseline is `realism/baseline/2026-12-01/baseline.perf.json` with `tickP95Ms: 6265.16` and `gridNightCloseP95Ms: 53.64` for seed 1. That gate is not in `scripts/release.ts#RELEASE_COMMANDS`.

## Seed-1 runtime probes

- `checkBudget('tick', 49)` -> pass; `checkBudget('tick', 3500)` -> `pass:false`, `maxMs:50`, `provisional:true`.
- A direct seed-1 `endPhase` measured **2,926 ms**; `checkBudget('tick', 2926)` returned `pass:false`. The seed-1 state was the real fixed opening (`gridTickEnabled:true`).
- `checkBudget('grid_night_close', 10)` throws `RangeError: unknown performance budget: grid_night_close`; the grid label exists only in the profile baseline, not in the budget table.
- `runPerformanceProfile({samples: 1, warmupSamples: 0})` (~15 s wall) returned every required label once; `grid_night_close` p95 **1 ms** vs `baselineP95Ms 100` / `limitMs 300`; `provider_day` p95 14,784 ms; `comparison.pass: true`.
- Budget-label inventory: `tick`, `observation`, `dispatch_round`, `provider_day`, `catalog_load`, `scoring`. Baseline-label inventory: `scoring_full`, `phase_commit`, `archive_write`, `archive_verify`, `manifest_write`, `grid_night_close`, `provider_day`. Only `provider_day` is shared by name; there is no live `grid` or `zone` label in either authority.

## What works

- Required labels are enforced as exactly-once in both default and strict comparison, and a missing label fails closed.
- The budget table has no `grid_night_close` entry, so callers cannot quietly attach the synthetic close to a budget name; it is a baseline-only label.
- `comparePerformanceProfile` skips an unlabelled optional sample in default mode rather than inventing an expected p95 (confirmed with `live_1m_grid_tick`: default pass, strict fails with `missing from baseline expectedP95Ms`).
- The wall-clock timing probe is deterministic in structure (fixed seed, bounded samples), and the profile uses one warmup/median rather than one noisy `Date.now()` sample.

## What is broken or missing

1. **No realism-heavy live labelled case (High).** The profile's only realism-heavy label is `grid_night_close`, which measures 1,024 cells x 1 layer, not the live 200 x 809 x 18-layer grid or the live `applyGridTickToState` path. The committed full-year baseline says the real 1 m grid Night close was 53.64 ms p95; the profile reports 1 ms on a synthetic fixture. A real grid regression does not move the profile metric.
2. **Stale live tick budget (High).** `PERFORMANCE_BUDGETS.tick` is 50 ms while `runPerformanceSuite` measures a live `endPhase` (seed 1 probe 2,926 ms) and the committed full-year baseline is 6,265 ms p95. The `provisional: true` field is carried but does not stop `pass:false`, so the suite is unconditionally red on this hardware rather than detecting changes.
3. **Two budget authorities diverge (Medium).** The profile compares `grid_night_close` against 100 ms x 3 and full-year `check-budgets` compares real Night close against 53.64 ms x 1.25 (67 ms); one gate is synthetic, the other is real, and the real one is absent from `RELEASE_COMMANDS`.
4. **No realism activation in the artifact (Medium).** The profile records no `runConfig`/seed/spatial settings, so a profile measured with realism disabled and a profile measured with realism enabled are indistinguishable to the comparator.

## Fixes

- Build the profile's `grid_night_close` sample on the live path (`applyGridTickToState` or `closeDayCell` over the real 1 m grid fixture) and use the committed full-year baseline (53.64 ms) or a new measured bound; keep the synthetic helper for unit parity only.
- Re-baseline `PERFORMANCE_BUDGETS.tick` from the committed reference or make `provisional` a non-blocking advisory that does not make `runPerformanceSuite.pass` permanently false; update the description to match the actual `CANONICAL_SYSTEM_ORDER`.
- Fold the full-year `scripts/bench/check-budgets.ts` gate into the release path (or align the profile baseline with it) so the real 1 m grid Night close is covered by one authority.
- Add `seed`, `catalogHash`, `rulesetId`, `spatial` and `realismDomainsActive` fields to `PerformanceProfile` so the comparator can reject cross-configuration profiles.

## Status

- Evidence: `docs-verified`, `source-verified`, `runtime-probed` (seed 1 endPhase, bound checks, one-sample profile).
- Outcome: **fail** — the published profile does not cover the live realism-heavy path, and the live tick budget is stale relative to the committed baseline.
