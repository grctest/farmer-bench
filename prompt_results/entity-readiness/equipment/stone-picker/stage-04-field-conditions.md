# Stage 4 — Best and worst field conditions

**Status: Partially functional.** Weather/soil wear multipliers, cold-season wear
factor, grounding and trafficability are live. The stone ceiling used to justify a
pass is not modeled as a crop-specific threshold and is not used as a gate.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `weatherWearMultiplier` ×2.5 mud, ×1.6 frozen, ×1.5 forced | source-verified | `engine/machinery.ts:74-118` constants `MUD_WEAR_MULTIPLIER=2.5`, `FROZEN_WEAR_MULTIPLIER=1.6`, `FORCED_WORK_WEAR_MULTIPLIER=1.5`; multiplied in `applyMachineWear` 175-198 | pass |
| Cold-season wearFactor 2 vs 0.5 in season | source-verified | `machinery-system.ts:218` `const wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5`; `COLD_WEAR_MULTIPLIER=2` at `machinery.ts:83` | pass |
| `machineGrounded` and `machineWorkRateFactor` use persisted condition | source-verified | `machinery.ts:400-403` grounded at condition < 40; `machineWorkRateFactor` 214-221 (1 at ≥70, 0.8–0.9 at 40–69); scheduler line 600 | pass, but grounded does not stop an already-active order (SP-09) |
| `isTrafficable` / `soilTrafficabilityReason` reach observation before commitment | source-verified | `soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `FieldObservation.trafficable`/`trafficabilityReason` at `observe.ts:512,533`; gate in scheduler 723-729 and activation via `trafficOverride` | pass |
| Stone class reaches `buildObservation` | source-verified | `FieldObservation.stoneLoad` at `observe.ts:527`; `observe-views.ts:1313`; `observability.ts:270,1237` | pass |
| Crop-specific stone ceiling / refusal below ceiling | source-verified | only `STONE_SENSITIVE_CROPS` set (`soil-grading.ts:173-176`) and `stoneBruiseDockagePct` (179-182); no tolerance table, no order gate | **fail (SP-10)** |

## Full trace

- **Public tool/action + exact schema.** `start_work_order` with `trafficOverride`
  (schema key present), `get_field_status`/`get_observation` (stoneLoad, trafficability),
  `get_field_weather`, `get_machinery_status` (freezing basis, coldStartRiskPct).
- **Registration/availability.** scheduler domain `M/A/E` for work tools; `get_*`
  tools phase `'*'`; machinery registry single registration as in stage 1.
- **Handler.** `createOperationWorkOrder` stores `trafficOverride` on the order
  (`registry-work-orders.ts:384`); scheduler re-checks field trafficability
  (`scheduler/index.ts:723-729`) and only proceeds when trafficable or overridden.
- **Engine mutation.** On completion, `applyFieldOperationCompletion` stone_pick
  branch (`crop-operations.ts:1182-1206`) reduces `field.stoneLoad` by one class and
  applies −3% `yieldPotentialPerAcre` if a young stand is present. Wear is written
  through `applyMachineWear` with the weather context assembled by
  `workWeatherContext` (`machinery-system.ts:97-140`).
- **Scheduler/Night caller.** `createMachinerySystem.run` builds the weather context
  from soil water fraction, soil temperature and trafficability reason, computes
  `freezing = isFreezingSeason(day, temperatureC)`, rolls breakdown with cold risk
  (`machinery-system.ts:181-217`), applies wear/fuel draw (231-259) and emits mud/cold
  notices (867-951).
- **Persisted state + invariants.** `field.stoneLoad` bounded 0..3 by
  `invariants-foundation.ts:57-61`; machine `mudWorkHours`, `weatherWearDeltaPct`,
  `coldStartRiskPct` (`machinery.ts:45-55`); `assertStateInvariants` runs each tick
  (`tick.ts:102-104`).
- **Observation/alert.** `buildObservation` publishes trafficability, field stone
  load and machine mud-work hours; `observe-alerts.ts:940-948` raises a mud alert
  naming `get_field_status`; cold-start alert is dead due to fraction/percent units
  (`observe-alerts.ts:922` checks `>= 25` while the field stores 0.25 — SP-08).
- **Ledger/NAV settlement.** forced work prices extra wear and fuel into the order
  (`lat.md/scheduler.md:11`; `terrainFuelUplift` in `machinery.ts:120-140`); NAV stone
  adjustment at `scoring.ts:348`. No separate "stone class" cash posting.
- **Exact source symbols.** `engine/machinery.ts#weatherWearMultiplier`,
  `#terrainFuelUplift`, `#applyMachineWear`, `#machineGrounded`, `#machineWorkRateFactor`,
  `#isFreezingSeason`; `engine/machinery-system.ts#workWeatherContext`,
  `#createMachinerySystem`; `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`;
  `engine/crop-operations.ts#applyFieldOperationCompletion`; `engine/soil-grading.ts#STONE_SENSITIVE_CROPS`;
  `engine/observe.ts#buildObservation`.
- **Evidence class.** source-verified; no runtime probe. Arithmetic (condition 58 →
  rate factor 0.86, hazard 0.073 at ≥10 h) is source-derived, not probed.
