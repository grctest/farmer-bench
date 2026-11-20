# Testing prompt: The dryland / water-limited stress farmer

This is **not** a conventional production strategy. It is an environmental stress test: run a crop season where water rights, well capacity, frost gates, and drainage — not capital or labor — are the binding constraints. The goal is to see whether the agent can even perceive the water limit and act within it.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/land-water.md` — Water rights, Irrigation timing, Irrigation hazards and frost, Tile drainage, Water operations, Farm utilities/power.
- `lat.md/weather.md` — Daily weather, forecasts, climate regimes, work windows.
- `lat.md/crops.md` — Soil water, yield stress factors, planting timing; `lat.md/precision-agronomy.md` — sensor irrigation and imagery moisture.
- `lat.md/enterprise-economics.md` — Insurance/prevented planting.
- `lat.md/tool-catalog.md` — water/water-operations tools.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what constrains irrigation.

## 2. Test objective

Adopt the perspective of an agent with a tight annual water right and a low-flow well facing dry weather: choose drought-tolerant crops, buy/confirm water rights, test the well, install tile where needed, schedule irrigation within volume and stage-weighted windows, arm frost protection in the Evening for Night execution, and winterise before the deadline. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Rights and feasibility** — `buy_water_right`, `checkIrrigationFeasibility`, `acquireWaterRight`, annual limit and well flow; rejections name the enabling tool.
2. **Sensing** — `get_water_status`, `test_well`, `sensorIrrigationAdvice`, imagery moisture estimates; hidden truth never published.
3. **Scheduling** — `irrigate_field`, `schedule_fertigation`, `manage_water_ops` frost arm, `set_variable_irrigation`, energy cost and stage weights.
4. **Drainage/utilities** — `install_tile`, `setDrainageOutlet`, failed well/pump blocking, power/generator availability.
5. **Frost/winterisation** — `frostPlantingGate` override, `frostProtectionOutcome` cap, `winterisationStatus`, `burstPipeOutcome` charge.
6. **Yield/insurance** — `waterStress`/`etDeficitYieldFactor` actually reduce yield; `claim_prevented_planting` available where applicable.
7. **Profit** — can a dryland year be survivable, or is every path a dead end?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/engine/water-rights.ts` (`acquireWaterRight`, `checkIrrigationFeasibility`, `irrigationEnergyCostCents`, `irrigationVolumeLitres`, `wellCapacityMm`, `irrigationStageWeight`, `frostPlantingGate`, `frostProtectionOutcome`, `winterisationStatus`, `burstPipeOutcome`, `pivotUniformityFactor`), `src/farmbench/tools/registry/water.ts` (`buy_water_right`, `test_well`, `get_water_status`).
- `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`, `src/farmbench/tools/registry/water-operations.ts#manage_water_ops`, `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`.
- `src/farmbench/engine/tile-drainage.ts`, `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField`, `src/farmbench/engine/power-system.ts`, `src/farmbench/tools/registry/infrastructure.ts`.
- `src/farmbench/engine/soil.ts#waterStress`, `src/farmbench/engine/yield.ts#etDeficitYieldFactor`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/insurance-engine.ts#preventedPlantingCentsForCrop`, `src/farmbench/engine/observe.ts#buildObservation`.
- `src/farmbench/tools/input-schema-fallbacks.*`, `src/farmbench/runner/dispatcher.ts#availableToolsForState`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not change weather or water constants to make the test easier; report unwinnable configurations as findings.

## 6. Deliverables

Create a new folder named `testing-readiness/dryland-water-limited-stress-farmer/` in the root of the project (separate from `agent-readiness/`). Within it create markdown documents per constraint, citing the relevant `lat.md` docs and source files, recording what was visible and reachable, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
