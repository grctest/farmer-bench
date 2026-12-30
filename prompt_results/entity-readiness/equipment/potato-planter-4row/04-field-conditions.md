# Stage 4 — Best and worst field conditions

**Verdict: functional in source, with one medium rate-scaling defect (F-02).**

Evidence class: **source-verified**. No runtime probe was run.

## Evidence matrix

| Gate | Observation | Source symbol | Class |
|---|---|---|---|
| Weather wear | `weatherWearMultiplier` = 2.5 on mud (`waterFraction ≥ 0.85`), 1.6 on frozen ground (`freezing` or `temperatureC < 2`), ×1.5 when `trafficOverride` is set | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | source-verified |
| Cold wear | `COLD_WEAR_MULTIPLIER` = 4 in the freezing season against a 0.5 field-work factor | `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | source-verified |
| Rate by condition | `machineWorkRateFactor`: 1 at ≥70, linear 0.8→0.9 for 40–69, 0 below 40 | `src/farmbench/engine/machinery.ts#machineWorkRateFactor` | source-verified |
| Grounding | `machineGrounded` is `condition < 40`; a machine that crosses 40 mid-order pauses the order and a grounded attachment fails the verdict | `src/farmbench/engine/machinery.ts#machineGrounded`, `machine-capability.ts` | source-verified |
| Trafficability | A non-trafficable field pauses the order at dispatch/resume (`TRAFFICABILITY` / `WORK_WINDOW_CLOSED`) unless `trafficOverride` is set | `src/farmbench/engine/scheduler/index.ts`, `lat.md/weather.md` | source-verified |
| Soil temp | Potato `minSoilTempC` is 7.2; cold seedbed warns, and zero predicted germination refuses `COLD_SEEDBED_ZERO_YIELD` | `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `registry-work-order-planting.ts` | source-verified |
| Stone load | Field observation publishes `stoneLoad`/`stoneCeiling`/`stoneBruiseRiskPct`; harvest stone bruise pricing reads persisted stone state | `src/farmbench/engine/observe.ts`, `src/farmbench/engine/crop-quality.ts` | source-verified |
| Frost | `frostPlantingGate` plus `FROST_CROP_HARDINESS_C.potato = 2`; a seeded forecast below hardiness gates with an override path | `src/farmbench/engine/water-rights.ts#frostPlantingGate`, `src/farmbench/engine/weather.ts` | source-verified |
| Observation before commit | Field view publishes `trafficabilityReason`, `soilTemperatureC`, `trafficable`, `weatherOutlook` band, `stoneLoad`; `buildObservation` includes the machine `grounded`/`available` state | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts` | source-verified |

## Trace

- **Weather context** is built per active order in
  `machinery-system.ts#workWeatherContext` and passed to `applyMachineWear` as
  `MachineWeatherContext`; a `trafficOverride` raises both wear and fuel.
- **Wear** is applied to both the power unit and the attached implement in the
  Night wear pass (`machinery-system.ts`), so mud/frozen work wears the planter.
- **Rate** is applied at dispatch as `productiveHours = hours ×
  machineWorkRateFactor(machine.condition) × (attachment factor) × (1 − slip)`.
- **Persisted state:** `field.trafficable`, `field.soil.temperatureC`,
  `field.stoneLoad`, `machine.condition`, `machine.mudWorkHours`.

## Finding

- **F-02 (Medium) — a worn planting implement does not slow the pass.**
  `scheduler/index.ts#conditionScalingAttachment` only resolves an implement factor
  when `order.operation === 'till' || order.operation === 'weed'`. For `plant` the
  planter is an attachment to the tractor, so its `machineWorkRateFactor` (0.8–0.9
  at condition 40–69) is never folded into `productiveHours`; only the tractor's
  condition scales. A nearly worn but ungrounded planter therefore works at full
  tractor rate.
  Fix: include `'plant'` (or every tractor-mounted operation) in the
  `conditionScalingAttachment` predicate.
  Regression: +two identical plant orders differing only in planter condition
  (100 vs 55) yield a slower `productiveHours` for the worn unit; −the tractor
  condition alone still scales the order once (no double application).