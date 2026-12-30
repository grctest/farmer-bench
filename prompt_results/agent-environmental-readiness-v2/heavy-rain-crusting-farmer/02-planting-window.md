# Planting into a rain-prone window

## Scope

Soil-temperature gate, seedbed and establishment factors, planting work orders binding machines and operators.

## What works

- **Soil-temperature gate is real and enforced.** `createPlantWorkOrder` calls `plantingSeedbedAssessment` → `germinationFactor(soilTempC, coldGerminationMinC)` and rejects at `predictedSeedQuality <= 0` with `COLD_SEEDBED_ZERO_YIELD`. On seed 1 the probe returned this at day 50 when soil was 9.61 °C (min 10 °C) and succeeded on day 51 at ~11 °C. Between the gate and the +8 °C full-warmth band the seed-quality factor reduces `yieldPotential` through `seedQuality`. *runtime-probed, source-verified.*
- **Calibrated planting windows and slopes are wired.** [`CALIBRATED_PLANTING_WINDOWS`](../../../src/farmbench/engine/timing-curves.ts#L309), [`calibratedPlantingSoilTempGate`](../../../src/farmbench/engine/timing-curves.ts#L422) and [`PLANTING_SLOPES`](../../../src/farmbench/engine/timing-curves.ts#L39) are consumed by planting settlement (`crop-completion.ts#applyPlantCompletion`) and by the zoned path (`crop-zones.ts#validateZonePlant`). *source-verified.*
- **Planting work orders bind real resources.** `plant_field` creates an active work order carrying `machineId`, `operatorId`, `configuredAttachmentId` and the planter setup; it refuses with `NO_CAPABLE_EQUIPMENT` until the tractor is configured (`configure_machine`) and is paused with `MACHINE_LAID_UP` during the calendar freeze window (day ≤ 45). *runtime-probed.*
- **Seed purchase is a real gate.** `order_input` filled 1,350,000 of 1,500,000 requested seeds (`PARTIAL_FILL`); the planter then drew `seed_units` from that inventory. *runtime-probed.*
- **Seedbed / establishment factors are priced** (`plantingSeedbedFactor`, `seedPopulationOutcome`, `setupFactor`, `plantingFitness`, `finalStandFraction`), and `get_field_status` publishes `seedbedPrepared`, `seedbedQuality`, `seedbedCurrentYear`. *source-verified, runtime-probed.*

## What is broken or missing for an AI agent

1. **The zoned planting path never creates a whole-field stand**, so the entire later crusting/replant telemetry (which reads `field.cropStand`) is unreachable. `createZonedPlantingWorkOrder` → `applyZoneDECommit` writes only `zone.cropStand`; `createCropStand`'s `emergedPlantsPerAcre`/`targetPlantsPerAcre` are not populated for zones. *runtime-probed, source-verified.*
2. **The planting tool never warns that heavy rain is coming.** There is no “rain forecast exceeds the 25 mm/48 h crusting threshold” warning or `manage_work_windows` hint in the `plant_field` response; the 3-day `forecastOutlook` lives only inside `get_observation`. *source-verified.*
3. **The soil-temperature gate is a hard stop at the gate value** (because `germinationFactor` returns 0 below `coldGerminationMinC`), contrary to the docs' “warn and lower predicted germination” framing; the tool can be used to interrogate the temperature gate only by attempting the plant and reading the refusal. *runtime-probed.*
4. **Work-window closures stack on top of planting decisions.** Seed 1 plant attempts failed `SMOKE_RESTRICTED` for three consecutive days (47–49) before the soil gate was the blocker on day 50. The `get_weather_forecast`/`manage_work_windows` read is available, but the planting tool does not name the retry day or whether the closure is short (it does provide `enablingTool: manage_work_windows`). *runtime-probed.*
5. **Zone planting cannot express a replant** in the `planPlantFanout` path (no `replant` flag); see stage 5. *source-verified.*
6. **The opening calendar freeze lays up every machine until day 45** (`machinery.ts#isFreezingSeason`). An agent planting early must `unlay_machine` (8,500 cents each) and `configure_machine`, then refuel; all of this is reachable but not signposted by `plant_field`. *runtime-probed, source-verified.*

## Fixes

- In `createZonedPlantingWorkOrder` / `applyZoneDECommit`, record per-zone `emergedPlantsPerAcre` and `targetPlantsPerAcre` (using the same `seedPopulationOutcome` values already computed) so a crusting loss and a replant trigger have a live baseline.
- Add a planting result advisory that checks `forecastWeather` for the next 48 h and returns `crustRisk: { probabilityP50, thresholdMm: 25, affectedSoils }` plus `enablingTool: get_weather_forecast` when the field is `loam`/`clay_loam`.
- Include `retryAfterDay` / window reason in `SMOKE_RESTRICTED` and the cold-seedbed refusal so an agent can plan the next appointment (the response already names `enablingTool`).
- Cover `unlay_machine`/`configure_machine`/`refuel` in the planting refusal's `enablingTool` chain.

## Evidence

- Evidence classes: `runtime-probed`, `source-verified`, `unit-tested`.
- Probe: seed 1, `order_input` day 1, machine lay-up days 47–51, `plant_field` attempts days 47–51; zoned and legacy paths.
- Related docs: [`lat.md/crops.md`](../../../lat.md/crops.md) (Planting timing and weather losses), [`lat.md/spatial-realism.md`](../../../lat.md/spatial-realism.md) (Field zones), [`lat.md/machinery-labor.md`](../../../lat.md/machinery-labor.md).

