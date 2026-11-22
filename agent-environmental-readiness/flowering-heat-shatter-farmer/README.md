# Flowering-heat-shatter farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow environmental strategy** — read the season outlook, time planting so anthesis misses hot windows, then harvest before late-season dryness shatters grain — can run a full 365-day season through FarmBench's public tool surface. The persona tracks GDD stage progression, watches forecast heat around flowering and late dryness before harvest. It does not optimise fertility, irrigate to cool canopies, or market grain: flowering heat and shatter are the whole edge.

## Scope and method

- Grounded in the non-test `lat.md` docs (especially [[lat.md/crops]], [[lat.md/crops#Planting timing and weather losses]], [[lat.md/crops#Yield and harvest]], [[lat.md/weather]], [[lat.md/weather#Climate regimes]], [[lat.md/season-workflows]], [[lat.md/information-programs]], [[lat.md/tool-domains]], [[lat.md/tool-catalog]], [[lat.md/simulation]], [[lat.md/scheduler]], [[lat.md/scoring]], [[lat.md/validity-evidence]]) plus `README.md`.
- Verified every section-4 symbol against real source with file/symbol/line citations; traced callers across `src/`, `scripts/`, work-order settlement, the dispatcher/tool surface and the simulation tick.
- The optional fixed-seed (`--seed 1`) runtime probe could **not** run: this environment injects `EIO reading "/workspace/farmer-bench/src/farmbench/*.ts"` for every available `bun` binary (`node_modules/.bin/bun`, v1.3.14), so `bun src/farmbench/cli.ts --help` and `catalog check` fail before loading any module. No live model provider was invoked. Findings are source-verified plus committed-artifact evidence (`docs/reference/scripted-year-baseline.json`); runtime unreproducibility is itself recorded in [findings-and-fixes.md](findings-and-fixes.md).
- Family-life/post-death succession, fertility, irrigation hardware, pest control and marketing are out of scope except where a flowering-date decision directly changes them.

## Verdict

**Not agent-ready.** The generic machinery works: the 4-phase/365-day clock runs 1460 ticks, GDD-driven stages really do reach `flowering`, planting/harvest work orders bind resources and settle real state, a genuine anthesis heat-kill gate exists and its `failed` stand carries a ~2% yield into harvest, and harvest applies a real (if generic) moisture/delay loss. But the **exact heat-and-shatter tech tree this persona depends on is dead in the running season**: `floweringHeatFactor` is used only by `scripts/calibration-report.ts:477`, `floweringHeatYieldFactor` has no callers anywhere, `shatterLossFactor` is used only by `scripts/calibration-report.ts:475`, and the calibrated `CALIBRATED_EXTREMES` heat-dome band and soybean 0.5 bu/ac shatter rule are data-only. The live heat response is a stage-agnostic `heatStressFactor` plus a binary kill at `tMax >= upperTempC + 6` (≈36 °C for corn/soybean), not the documented 35 °C / 5–10 %-per-day grain-set curve. No observation surfaces a predicted flowering date, forecast heat at anthesis, shatter risk, or even a `deathCause` after a heat kill, so the agent cannot perceive the risk it is supposed to manage. All three fixed-seed reference years are unprofitable (seed 1: −$56,345.94) and no heat/shatter driver or scenario exists to prove the edge pays.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Field/climate/forecast reads work; no predicted flowering date, heat-at-anthesis or shatter view. |
| 2. Stage tracking | [stage-2-stage-tracking.md](stage-2-stage-tracking.md) | `stageForGdd` really reaches `flowering`; no GDD-to-flowering forecast or stage alert. |
| 3. Planting steer | [stage-3-planting-steer.md](stage-3-planting-steer.md) | Planting work orders and settlement work; there is no `plantingDay` argument and no heat-aware reason to steer. |
| 4. Flowering heat | [stage-4-flowering-heat.md](stage-4-flowering-heat.md) | **Documented heat curves dead**; live effect is generic heat stress plus a rare 36 °C kill; `deathCause` never surfaced. |
| 5. Late dryness and shatter | [stage-5-late-dryness-and-shatter.md](stage-5-late-dryness-and-shatter.md) | A generic harvest loss is real; `shatterLossFactor` and the 0.5 bu/ac rule are dead; no pre-harvest risk. |
| 6. Harvest settlement | [stage-6-harvest-settlement.md](stage-6-harvest-settlement.md) | Heat-killed stands and harvest moisture/delay do reach bushels and graded lots, but not through the documented curves. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | **All fixed seeds lose ~$49k–$56k; no heat/shatter scenario or profitability floor.** |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-08 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 interactive/night phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`); [[lat.md/simulation#Phase clock]], [[lat.md/core-primitives#Calendar]].
- `stageForGdd` (`src/farmbench/engine/phenology.ts:211-225`) labels `flowering` at `0.5 <= gdd/gddTarget < 0.7`; `floweringHeatYieldFactor` (`src/farmbench/engine/timing-curves.ts:457-475`) instead requires `stage === 'VT_R1' | 'R1_R2' | 'anthesis'`. The bridge helper `waterStressStageFor` (`src/farmbench/engine/yield.ts:151-173`) already maps `'flowering'` to those names — but only for water stress.
- Crop heat ceilings come from catalog `gdd.upper_c` (`src/farmbench/engine/crop-completion.ts:636`): corn/corn_early/soybean 30 °C, small grains 25–29 °C, sorghum/sunflower 38 °C. The live kill gate is `upperTempC + 6` (`src/farmbench/engine/agronomy.ts:1101`), i.e. 36 °C for corn/soybean, versus the calibrated 35 °C rule.
- Live daily temperature is monthly normals + a bounded persistent offset + daily noise (`src/farmbench/engine/weather.ts:103-148,877-900`): July `tMax` normal 30 °C (`:83`), so the documented heat-dome trigger (`>35 °C for ≥5 July days`, `calibrated-weather.ts:262-270`) is data-only and rarely physically reached.
- `deathCause: 'heat'` is written at `src/farmbench/engine/agronomy.ts:1116` (and `crop-zones.ts:497`) and declared at `phenology.ts:38`, but no observation or tool reads it (grep across `src/farmbench/**/*.ts` finds only those three sites).
- Heat-kill settlement is real: the failed stand's `cumulativeQuality` is capped at 0.02 (`agronomy.ts:1117-1120`) and harvest computes `biologicalYield(yieldPotentialPerAcre, cumulativeQuality)` (`crop-completion.ts:786-789`), so a heat-killed field yields ~2 % of potential.
- Live pre-harvest loss is `moistureCoupledHarvestLossPct` (`harvest-moisture.ts:226-255`) with `DRY_SHATTER_MOISTURE_PCT = 12` (`crop-completion.ts:97`) and `daysDelayed × 0.3` percentage points (`:250`); the calibrated 0.5 bu/ac below 11 % (`calibrated-weather.ts:359-360,414-424`) is not called.
- `get_weather_forecast` is registered (`src/farmbench/tools/registry/observe.ts:412`) and its fallback schema exposes `days` and `field_id` (`input-schema-fallbacks.json`), but `get_field_status` (`registry/observability.ts:94`) exposes only `gddAccrued` and `crop.stage` — no flowering date to align a forecast with. [[lat.md/tool-domains#Schema fallbacks]]
- `plant_field` has no `plantingDay`/`planting_date` key: `plantingDay` is the work-order completion day (`crop-completion.ts:638`), so anthesis steering is indirect via when the agent submits the order and when the scheduler runs it. [[lat.md/scheduler#Work orders]]
- No heat/shatter lifecycle driver or scenario exists (`runner/lifecycle-drivers.ts`, `runner/scenario-library.ts`, `runner/personas.ts` contain no heat/shatter/flowering entries).
- Reference evidence: `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable: false` on all three, one harvested lot. [[lat.md/validity-evidence#Baselines]]
