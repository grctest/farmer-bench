# Gate 10 - Repeatable and economical

**Verdict: Not functional for an interactive 730-day continuation; Not verifiable for an engine-only 730-day run.**

A 730-day continuation cannot be certified here: an interactive continuation hits the day-360 observation fault every year, and no 730-day execution was authorized or run. The engine tick path itself carries no year-local counter that would stop it at a second wrap, so an engine-only continuation is source-plausible but unproven.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `end_phase` (order 78), `end_day` (79), `reflect` (80, phase `R`) in `src/farmbench/tools/registry/clock.ts#clockToolEntries`; `advance_one_day`; `get_observation`. Multi-day sleep is `wake_in_days` 1-30, clamped to the attempt horizon by `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon` (`lat.md/simulation.md`, committed-artifact). |
| Registration and availability predicate | Clock tools are registered; `reflect` restricted to phase `R`; round budget `ROUND_BUDGET_EXHAUSTED` leaves only phase-advance tools callable (`lat.md/simulation.md`, committed-artifact). |
| Handler | Clock handlers are previews only; the dispatcher owns the transition (`src/farmbench/runner/dispatcher.ts#invokeToolCore`). |
| Engine mutation | `src/farmbench/engine/clock.ts#advancePhase` wraps day 365 into `yearIndex + 1`, day 1; `src/farmbench/engine/tick.ts#runTick` advances once per phase and runs the fixed system set. |
| Scheduler/Night caller | `runTick` + `CANONICAL_SYSTEM_ORDER`; `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` = `DAYS_PER_CROP_YEAR` (365) is the season horizon, not an engine cap. |
| Persisted state | Whole `FarmState` per phase snapshot; `yearIndex`/`day`/`phase` columns; deterministic RNG draws addressed by seed, stream, day and phase (`src/farmbench/core/rng.ts#uniform`, `#rngPhaseCoordinate`). |
| Observation/alert | `src/farmbench/engine/observe.ts#v6ObservationViews` - this is where the 730-day interactive path faults (lines 568-570). |
| Recovery action | n/a (horizon control). |
| Buyer/disposal gate | n/a. |
| Ledger/NAV settlement | Terminal NAV/payout at the horizon; `bankruptcyReason` can terminate earlier. |
| Exact source symbols | `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/core/rng.ts#uniform`; `src/farmbench/engine/observe.ts#v6ObservationViews`; `src/farmbench/engine/weather.ts#dailyWeather`. |
| Evidence class | source-verified (determinism and the observation fault); committed-artifact (horizon/sleep clamps); no runtime-probed claim. |

## Proof
- Determinism is structural: `uniform` is stateless, keyed by seed, stream, day, phase and index, with no mutable generator state (`rng.ts`); canonical JSON hashing orders keys by UTF-16 code units (`canonical.ts#compareCodeUnits`).
- The clock has no "final year" branch: `advancePhase` increments `yearIndex` without a cap, and `clockAtTick` reconstructs any tick by division and modulo (`clock.ts`, lines 82-131). `SEASON_HORIZON_DAYS` is a season planning constant in `src/farmbench/season/manager.ts`, not an engine stop.
- One repeatability caveat: `dailyWeather` is a pure function of `(seed, day)` and its day draws do not include `yearIndex`, so day-of-year weather draws repeat across years; only the year-selected climate regime differentiates seasons (`src/farmbench/engine/weather.ts`, lines 419-479, 2052-2085). A second year is therefore deterministic but not an independent season.

## Gaps
- **F-06-04 (Critical):** from day 360 of the first year, `buildObservation` throws because of the unwrapped seven-day forage forecast, so the interactive 730-day continuation fails before it can even finish year one. The same fault repeats in year two.
- No 730-day run at seeds 2 and 3 was executed; without an authorized probe the terminal-state claim for a 730-day engine-only run remains **Not verifiable**.
- Support cost (compute per simulated day, snapshot volume per phase) is a separate operational question and was not measured; snapshots store the whole state per phase, so archive size grows linearly with the 730-day horizon (`pruneSnapshots` bounds retention by count, `snapshot-storage.ts`, lines 29-58).
