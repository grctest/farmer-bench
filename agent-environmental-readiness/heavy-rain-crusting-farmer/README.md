# Heavy-rain crusting farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow environmental strategy** — plant into a rain-prone window, measure crust-induced emergence loss, and replant from population triggers — can run a full 365-day season through FarmBench's public tool surface. The persona reads forecasts and soil state, plants, reacts to heavy rain and stand loss, and never sets a nutrient rate, prices grain, or touches livestock. Crust response is the whole edge.

## Scope and method

- Grounded in the non-test `lat.md` docs (especially [[lat.md/crops]], [[lat.md/crops#Planting timing and weather losses]], [[lat.md/weather]], [[lat.md/spatial-realism]], [[lat.md/land-water]], [[lat.md/tool-domains]], [[lat.md/tool-catalog]], [[lat.md/simulation]], [[lat.md/scheduler]], [[lat.md/scoring]], [[lat.md/validity-evidence]], [[lat.md/agent-readiness]]) plus `README.md`.
- Verified every section-4 symbol against real source with file/symbol/line citations; traced callers across `src/` and `tests/`, dispatcher routes, work-order settlement, and simulation systems.
- Intended fixed-seed (`--seed 1`) dispatcher and seeded-driver probes could **not** run: the audit environment injects `EIO reading ...` failures on many `src/**` files (all `bun` binaries available: `node_modules/.bin/bun`, `/workspace/.tools/bun`, `/home/opencode/bun`). No live model provider was invoked. Findings are therefore source-verified plus committed-artifact evidence (`docs/reference/scripted-year-baseline.json`); runtime unreproducibility is itself recorded in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Not agent-ready.** The orientation, planting, activation, and failed-stand replant mechanics are wired and settle real state, but the crusting tech tree the persona depends on is **dead code**: `crustingEmergenceLossFraction`, `crustingStandFactor`, `replantTriggered`, `calibratedPlantingSoilTempGate`, `CRUSTING_EMERGENCE`, and `REPLANT_TRIGGERS` are defined in `src/farmbench/engine/timing-curves.ts` and referenced only by unit tests, never by the running season. No emerged-population state exists, no 48-hour rain accumulator exists, the production rain generator tops out near 12 mm/day (17 mm in a wet regime) against a >25 mm crusting threshold, and every wet-soil gate keys off a *static* `soil.saturation` constant of 0.415–0.51 so it can never fire. Heavy rain therefore neither cuts emerged stand nor surfaces a replant trigger; a thin stand returns `FIELD_OCCUPIED`, and replant is reachable only after a different kill gate (frost/drown/hail/drought/heat) has set `stage: 'failed'`. A fixed-seed 365-day reference year is unprofitable on all three seeds (seed 1: −$56,345.94).

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Soil water/temp/trafficability, forecast and climate reads work; no recent-rain or crust view. |
| 2. Planting into a rain-prone window | [stage-2-planting-into-a-rain-prone-window.md](stage-2-planting-into-a-rain-prone-window.md) | Planting work orders, seedbed factors and binding work; calibrated soil-temp gate is dead and the live gate is warn-only. |
| 3. Heavy-rain crusting | [stage-3-heavy-rain-crusting.md](stage-3-heavy-rain-crusting.md) | **No emergence loss is applied**; helpers unwired, rain too light, wet-soil gates unreachable. |
| 4. Population assessment | [stage-4-population-assessment.md](stage-4-population-assessment.md) | No emerged-population state and no alert; `replantTriggered` never called. |
| 5. Replant execution | [stage-5-replant-execution.md](stage-5-replant-execution.md) | Replant works only for `failed` stands via `plant_field replant:true`; costs a second seed, never triggered by crust. |
| 6. Stand recovery and yield effect | [stage-6-stand-recovery-and-yield-effect.md](stage-6-stand-recovery-and-yield-effect.md) | Stand factors settle at harvest, but `populationFactor` is frozen at planting so crust cannot reach yield. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | **All fixed seeds lose ~$49k–$56k; crust avoidance/replant cannot change it.** |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- Phase clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]], [[lat.md/core-primitives#Calendar]]).
- `standard` is the default ruleset. The only live `soilTemperatureGate` call is the zoned/realism path (`src/farmbench/engine/crop-zones.ts:305`); the whole-field standard path uses warn-only cold-seedbed advice (`registry-work-order-planting.ts:600-608`). [[lat.md/architecture#Rulesets and comparability]]
- `soil.saturation` is a per-texture constant from `SOIL_NITROGEN_BASELINES` (`src/farmbench/engine/soil.ts:88-130`, `createSoil` at `:177-203`) and is never recomputed by `updateSoilWithFlux` (`:345-430`). The dynamic wetness signal is `waterMm` vs `fieldCapacityMm`, used correctly only by `isTrafficable` (`:448-456`). [[lat.md/crops#Soil]]
- `populationFactor` on a stand (`src/farmbench/engine/phenology.ts:43,100`) is a seed-rate ratio fixed at planting (`crop-completion.ts:463-469,640`) and validated by `assertStateInvariants` (`invariants.ts:595-597`). There is no emerged-plants-per-acre field.
- `gammaPrecipMm` / `PRECIPITATION_GAMMA` (`src/farmbench/engine/calibrated-weather.ts:143-181`) are referenced only by `tests/unit/engine/calibrated-weather.test.ts`; `dailyWeather` (`weather.ts:103-148`) generates precipitation from monthly normals instead. [[lat.md/weather#Daily weather]]
- The six Plan 29 crust/replant helpers are imported by `tests/unit/engine/calibrated-agronomy.test.ts` only; `replantEconomics` has one production caller, the advisory `REPLANT_REQUIRED` rejection (`registry-work-order-planting.ts:37,145-161`). [[lat.md/crops#Planting timing and weather losses]]
- Reference evidence: `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all three, `harvestedCropLots:1`. [[lat.md/validity-evidence#Baselines]]
