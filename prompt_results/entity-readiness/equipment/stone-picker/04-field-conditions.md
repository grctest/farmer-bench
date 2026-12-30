# 04 — Best and worst field conditions

Stage verdict: **Fully functional (source-verified)** with one work-rate caveat
(F-02 in stage 03).
No runtime probe was performed.

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Mud wear multiplier | `MUD_WEAR_MULTIPLIER = 2.5` at water fraction ≥ 0.85 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | source-verified |
| Frozen wear multiplier | `FROZEN_WEAR_MULTIPLIER = 1.6` when temperature < 2 °C | same | source-verified |
| Forced-work multiplier | `FORCED_WORK_WEAR_MULTIPLIER = 1.5` when `trafficOverride` | same | source-verified |
| Cold-season wear factor | `wearFactor = (freezing ? 4 : 0.5) × …` per work tick | `src/farmbench/engine/machinery-system.ts` | source-verified |
| Fuel uplift in mud/frozen | `terrainFuelUplift`: +15% mud, +5% frozen, +10% forced | `src/farmbench/engine/machinery.ts#terrainFuelUplift` | source-verified |
| Grounding | `machineGrounded` = `condition < 40`; `machineWorkRateFactor` returns 0 below 40, 0.8–0.9 at 40–69, 1.0 at ≥70 | `src/farmbench/engine/machinery.ts#machineGrounded`, `#machineWorkRateFactor` | source-verified |
| Grounding pauses order | machinery tick pauses active orders when a machine is grounded and adds `MACHINE_GROUNDED` notice | `src/farmbench/engine/machinery-system.ts` forced-pause block | source-verified |
| Trafficability basis | `isTrafficable`/`soilTrafficabilityReason` on persisted `field.soil` (frozen < 2 °C; saturated ≥ 0.85 available water or ≥ 0.75 WFPS) | `src/farmbench/engine/soil.ts#soilTrafficabilityReason`; `agronomy.ts` writes `field.trafficable` each tick | source-verified |
| Scheduler pauses untrafficable field | pauses order with `field not trafficable`; `trafficOverride` bypasses and prices extra wear | `src/farmbench/engine/scheduler/index.ts` | source-verified |
| Frozen ground pause | machinery tick pauses a freshly worked order on frozen soil; `FROZEN_GROUND` notice | `src/farmbench/engine/machinery-system.ts` | source-verified |
| Weather reaches observation | `trafficabilityReason` and preview fields published in field projection | `src/farmbench/engine/observe-views.ts#projectFieldBlocks` | source-verified |
| Stone class reaches observation | `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneBruiseRiskAfterPickPct`, `stoneStrikeOddsPct` | `observe-views.ts` field block | source-verified |
| Best ground gate | stone exceeding `stoneCeilingByCrop`; below ceiling refused at creation with `BELOW_STONE_CEILING` | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` | source-verified |
| Worst ground effect | saturated (>0.85 saturation) adds +0.05 compaction; frozen (≤0 °C) adds +0.03; `STONE_PICK_POOR_CONDITION` notice names `manage_work_windows` | `src/farmbench/engine/crop-operations.ts` `stone_pick` branch | source-verified |
| Slow-pass liability | wet/frozen work also raises wear ×2.5/×1.6 and fuel uplift; untrafficable ground pauses the pass | machinery system + scheduler | source-verified |

## Trace

- **Tool**: create order with `start_work_order`, read field state via `get_field_status` /
  `get_observation`. Field observation includes `trafficabilityReason` and stone
  before/after projection.
- **Handler**: `createOperationWorkOrder` refuses stone-pick below the crop
  ceiling (default 1 for bare/unmapped fields; potato/sugar-beet/dry-bean 0;
  small grains 1; sunflower/canola 2) via
  `src/farmbench/engine/soil-grading.ts#stoneCeilingByCrop`.
- **Engine mutation**: `applyFieldOperationCompletion` removes one stone class
  and adds `compaction` for saturated/frozen ground; trampled young stands lose
  3% `yieldPotentialPerAcre`.
- **Scheduler/Night**: scheduler pauses untrafficable ground; machinery tick
  applies wear multiplier and pauses frozen ground; agronomy tick rewrites
  `field.trafficable`.
- **Observation**: `buildObservation` -> `buildObservationContext` ->
  `projectFieldBlocks` publishes the stone and trafficability data.
- **Settlement**: compaction flows into `compactionYieldFactor` and grading;
  stone passes into harvest dockage.
- **Invariants**: `stoneLoad` bounded to 0..3 by
  `src/farmbench/engine/state/invariants-foundation.ts` and compaction bounded.

## Finding

F-02 (carried from stage 03) is the only partial pass here: a 40–69 condition
picker is not slowed by the work-rate factor; grounding below 40 still blocks
the work.
