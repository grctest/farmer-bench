# Stage 4 — Best and worst field conditions

**Stage verdict:** **Partially functional**. Mud/frozen/forced wear multipliers, cold-season wearFactor, grounding, condition-band rate factor and a pre-order trafficability/frost/cold-seedbed gate are source-verified. Frozen ground arriving *after* order creation is only priced as wear, not paused (PP4-13), and the frost forecast is caller-controlled (PP4-11).

**Persona/evidence:** seed not selected (no probe authorized), ruleset `standard`, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Gate | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Effective — mud ×2.5, frozen ×1.6, forced ×1.5 wear | `engine/machinery.ts:74-118`; `weatherWearMultiplier` (`:95-118`) | source-verified | PASS |
| Effective — cold-season wearFactor 2 vs 0.5 in season | `engine/machinery-system.ts:181,218`, `COLD_WEAR_MULTIPLIER` (`machinery.ts:83`) | source-verified | PASS |
| Effective — `machineGrounded` <40, `machineWorkRateFactor` 1 at ≥70 / 0.8–0.9 at 40–69 | `engine/machinery.ts:214-221,332,401-403`; `scheduler/index.ts:600` | source-verified | PASS |
| Reachable — trafficability, stone class, soil temp, frost reach observation | `engine/observe.ts:512-558`; `observe-alerts.ts:1381-1420`; `workWeatherContext` (`machinery-system.ts:97-139`) | source-verified | PASS |
| Reachable — frost forecast from seeded weather | `registry-work-order-planting.ts:962-1003` (caller `forecastMinC` wins) | source-verified | **FAIL — PP4-11** |
| Executed — frozen ground pauses work at Night | `machinery-system.ts:159-260` (no trafficability re-check) | source-verified | **FAIL — PP4-13** |
| Observable/economical — forced pass priced into order | `registry-work-order-planting.ts:391,911`; `machine-capability.ts`/`work-orders.ts` `trafficOverride` | source-verified | PASS |

## Full trace

- **Public tool / action + exact schema.** `plant_field` accepts `trafficOverride`, `forecastMinC`, `frostOverride` (registry-work-order-planting.ts:391,962-974); generated schema omits `trafficOverride` from the closed per-tool view but includes it in shared validation keys (PP4-04). `get_field_status`, `get_field_microclimate` (observability) expose soil temp, stone and frost.
- **Registration / availability predicate.** `plant_field` is phase-gated M/A/E; the cold-seedbed hard gate `COLD_SEEDBED_ZERO_YIELD` returns `enablingTool: 'plant_field'` advice (`:930-943`). Trafficability gate `FIELD_NOT_TRAFFICABLE` (`:532-534`).
- **Handler.** `createPlantingWorkOrder` reads `field.soil.temperatureC`, `timingSlopeForCrop(crop.id).slope.minSoilTempC`, computes `predictedSeedQuality` (`:913-943`), applies `frostAdjustedForecastMinC`/`frostPlantingGate` (`:975-1003`) and sets `failedStandRisk`/`frostStandFailed` onto the effect (`:1005-1022`). `trafficOverride` is copied onto the effect (`:911`). `collectPlantingWarnings` emits `stone_load`, `cold_seedbed`, `past_final_planting` warnings (`:92-198`) — advisory, not blocking except cold-zero-yield.
- **Engine mutation.** At Night, `workWeatherContext` resolves the order's field soil temperature, water fraction and `soilTrafficabilityReason` (`machinery-system.ts:97-139`); `weatherWearMultiplier` maps water ≥0.85 → 2.5, temp <2 °C → 1.6, and `trafficOverride` → ×1.5 (`machinery.ts:74-118`); `applyMachineWear` persists `min(5, hours × wearFactor × 0.1 × weatherMultiplier)` plus `mudWorkHours`/`weatherWearDeltaPct` (`machinery.ts:175-198`). `machineWorkRateFactor(condition)` reduces productive hours (`scheduler/index.ts:598-602`).
- **Scheduler / Night caller.** `createMachinerySystem.run` applies wear/breakdown each tick for active orders (`machinery-system.ts:159-260`); plant orders are disabled if grounded (`machine-capability.ts:81-92`); frost-pocket facts do not gate the Night pass (PP4-13).
- **Persisted state + invariants.** Machine condition/hours/`mudWorkHours`/`weatherWearDeltaPct` persisted; field `frostRiskFlag` set on frost-gated planting (`registry-work-order-planting.ts:302-311`); invariants bound condition to 0..100 and money to integers (`invariants.ts:896-903`).
- **Observation / alert.** `FieldObservation` exposes `trafficable`, `trafficabilityReason`, `soilTemperatureC`, `stoneLoad`, `frostPocketOffsetC`, `frostDamagePct` (`observe.ts:512-558`); frost and cold-start alerts name `refuel`/`lay_up_machine` (`observe-alerts.ts:927-937`); `MACHINE_BREAKDOWN` maps to `repair_machine` (`:1499`).
- **Ledger / NAV settlement.** Wear reduces `resaleValueCents` through `withRecomputedResale` (`machinery.ts:286-298`), which `scoreFarmRun` sums into NAV (`scoring.ts:461-462`); forced work raises fuel via `terrainFuelUplift` (`machinery.ts:121-140`) and burn via `machineFuelBurnL` (`machinery-system.ts:198-202`).

Linked findings: PP4-11, PP4-13.
