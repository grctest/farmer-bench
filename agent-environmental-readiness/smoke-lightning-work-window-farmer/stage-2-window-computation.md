# Stage 2 — Window computation

The question is whether the work window is a real, consolidated per-day verdict derived from seeded weather flags rather than a static label. The flag generator and the three-way consolidation are real code, but the window is computed on a detached RNG stream that no field/weather system feeds, it is never switched on for normal runs, and its verdict is returned to exactly one caller that nothing downstream consumes.

## What works

- `workWindowForDay(seed, yearIndex, day)` returns a genuine seeded per-day record: `smokeIndex = round(uniform(seed, 'weather.ops', day, 'smoke', 0) * 100)`, a Bernoulli `lightningWindow`, and `restartDelayHours` (`src/farmbench/engine/work-windows.ts:45-66`). It is deterministic: `tests/unit/engine/work-windows.test.ts:30-36` asserts equal outputs for equal `(seed, day)` and an index in 0–100.
- Lightning is seasonally scaled rather than a flat constant: `LIGHTNING_BASE_PROBABILITY = 0.06` multiplied by `2` on days 120–260 and `0.4` otherwise (`:15,51-58`). `SMOKE_RESTRICT_INDEX = 55` is a single published threshold (`:13`).
- Both drivers live on the isolated `weather.ops` stream declared in `src/farmbench/core/rng.ts:84`, so draws do not perturb weather, pests or markets — [[lat.md/simulation#Determinism]].
- `assessWorkWindow(state, trafficable)` genuinely consolidates smoke, lightning and field trafficability into distinct `spray`/`harvest`/`outdoor` statuses with reason codes (`engine/work-windows.ts:101-138`). Smoke 0–34 = `open`, 35–54 = `marginal`, ≥55 = `closed` (`:108-114`); lightning forces `closed` for spray and harvest and closes outdoor together with `!trafficable` (`:116-136`). This is a computed verdict, not a stored label. [[lat.md/weather#Work windows]]

## What is broken or missing for an AI agent

- **Off by default in every real run.** The seam only exists if `enableWorkWindows` runs (`engine/work-windows.ts:69-84`); its only production caller is the `manage_work_windows action=enable` tool (`tools/registry/work-windows.ts:32-37`). No run config, opening scenario, scripted driver, lifecycle driver or scenario family calls it (verified by searching `src/farmbench/{runner,season,cli}` and the engine facade). With no seam, all reads are hard-coded neutral — smoke 0, lightning false (`engine/work-windows.ts:105-107`) — so a seeded season never produces a single smoke or lightning day unless the agent discovers and opts in.
- **Not consolidated with actual weather.** `dailyWeather` (`src/farmbench/engine/weather.ts`) drives the live spray and harvest gates (`tools/work-order-label-checks.ts:105-116,276-285`; `tools/registry-work-order-harvest.ts:210-230`), while the work window draws independently on `weather.ops` (`engine/work-windows.ts:50-58`). There is no bridge: a hot, stormy, high-wind day can be "open" in the consolidated read, and a clear dry day can be "closed." The verdict is a parallel weather channel, not a consolidation of the world's weather.
- **`yearIndex` is accepted but unused.** The parameter is threaded through `workWindowForDay`, `enableWorkWindows` and `advanceWorkWindowNight` (`engine/work-windows.ts:45-49,76-80,93`) yet appears only in the returned record (`:60`), never in the `uniform`/`bernoulli` coordinates (`:50-58`). Multi-year runs repeat the same flags on the same day-of-year.
- **Two different seeds feed one seam.** `enableWorkWindows` hard-codes `'farmbench'` (`:77`); `advanceWorkWindowNight` uses the run seed passed from `labor-system.ts:553,568-569` (`:90-93`). The day a window is enabled therefore disagrees with what the same day produces after the next night with the run's actual seed — including the required `--seed 1` case.
- **Uncalibrated thresholds.** Because smoke is a uniform 0–100 index, `SMOKE_RESTRICT_INDEX = 55` closes roughly 45% of days and the `marginal` band at 35 (`:111`) covers about two-thirds; nothing ties the index to a catalog, a source register or `dailyWeather`. The seasonal lightning multiplier is a hard-coded day-range band, not a forecast. These are implementation choices, not calibrated mechanics; per scope guardrails the smoke *source* itself is not audited here, only the fact that the verdict is detached.

## How to fix

- Enable the seam at run creation (e.g. from `src/farmbench/engine/run-config.ts#resolveRunConfig` / `facade.ts#createRun`, or a documented scenario flag) so a fixed-seed season actually has smoke/lightning days; keep `"absent seam = neutral"` only for legacy hash comparability, and label it `enabled:false`.
- Re-derive smoke and lightning from the same `dailyWeather` day record the spray/harvest gates use, or pass those flags into `assessWorkWindow` as observed conditions rather than drawing a second stream.
- Add `yearIndex` to the RNG phase coordinate (e.g. `rngPhaseCoordinate(yearIndex, 'smoke', ...)` from `src/farmbench/core/rng.ts`) and thread the run seed through `enableWorkWindows` so enable and night agree.
- Move `SMOKE_RESTRICT_INDEX`, the marginal band and the lightning seasonal multiplier into the calibration/catalog path (`src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`, [[lat.md/validity#Calibration and performance]]) and publish the resulting closure rate as a scenario band.

## Evidence

Source-verified: `engine/work-windows.ts:13,15,45-66,69-84,90-93,101-138`; `core/rng.ts:84,97-104,263-273`; `engine/weather.ts` (`dailyWeather`); `tools/work-order-label-checks.ts:105-116,276-285`; `tools/registry-work-order-harvest.ts:210-230`; `tools/registry/work-windows.ts:32-44`; `tests/unit/engine/work-windows.test.ts:30-36`. Runtime seeded generator probe unavailable (environment EIO), see folder README.
