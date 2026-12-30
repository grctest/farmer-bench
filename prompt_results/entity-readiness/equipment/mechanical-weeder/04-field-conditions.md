# 4. Best and worst field conditions

## Scope anchor

Best ground is trafficable, weed-emerging, dry enough to kill rather than
transplant weeds; worst is mud, frost, crusted/compacted seedbed, and a pass
forced through a trafficability gate. `weatherWearMultiplier` applies ×2.5 mud,
×1.6 frozen, ×1.5 forced; cold-season wearFactor 4 vs 0.5 in season;
`machineGrounded` and `machineWorkRateFactor` use persisted condition;
`isTrafficable`/`soilTrafficabilityReason` and weed pressure reach
`buildObservation` before committing.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Soil trafficability | `engine/soil.ts#soilTrafficabilityReason` (line 466), `#isTrafficable` (line 684) | Maps soil water/WFPS/temperature to `trafficable` / field-capacity / saturated / frozen. Used by activation window gate (`registry-work-orders.ts` 1100), scheduler pauses (`scheduler/index.ts` 986, 1264, 1834, 1912) when `!field.trafficable && !trafficOverride`, and `workWeatherContext` (`machinery-system.ts` 200-207). | source-verified |
| Forced pass | `trafficOverride` flag on the order / effectData | When supplied, bypasses the trafficability pause/refusal; `weatherWearMultiplier` adds ×1.5 and `terrainFuelUplift` adds 0.10. Refusal/pause without it is non-destructive. | source-verified |
| Weather wear | `machinery.ts#weatherWearMultiplier` (line 166) | `waterFraction ≥ 0.85` → ×2.5; else `freezing` or temp < 2 °C → ×1.6; `trafficOverride` multiplies ×1.5 on top. Mud precedence over frozen is documented only by code (see F-04). | source-verified |
| Cold-season wear | `machinery-system.ts` wearFactor (lines 488-492) | `(freezing ? COLD_WEAR_MULTIPLIER (4) : 0.5) × (1 + fuelQuality) × (1 + fouling)`. Applied via `applyMachineWear`. | source-verified |
| Condition rate/grounding | `machinery.ts#machineWorkRateFactor` (line 362), `#machineGrounded` (line 767, `GROUNDED_CONDITION = 40`) | 1.0 at condition ≥70; 0.8–0.9 in 40–69; 0 below 40; grounded at <40. `createMachinerySystem` pauses an active order when a machine crosses the threshold mid-job (`grounded` set, notice `MACHINE_GROUNDED`). | source-verified |
| Weather/weeding quality | `engine/application-constraints.ts#weedPassTimingOutcome` (line 1065) | Late canopy (`flowering`/`grain_fill`/`mature`) cuts efficacy (0.75), low skill (<0.5) cuts (0.85/0.6), tight rows (<0.3 m) add injury; injury is bounded 0.15 and persisted as `sprayDamage`. | source-verified |
| Observation before commit | `engine/observe-views.ts` `trafficabilityReason` (5429), `workWearMultiplier`/`terrainFuelUpliftPct` (5438-5447), `weedRisk` (5470-5519), `weedStage`/`weedPressure`/`weedControl` (5564-5590) | Trafficability and wear/fuel multipliers plus a `weedRisk` block are always published. **Gap F-01**: the stage/pressure/next-tool block is skipped when the opening field has no persisted `weedSeedbank`. | source-verified |
| Frost pause | `machinery-system.ts` frozen-pause loop (lines 285-315) | A field whose `soilTrafficabilityReason === 'frozen'` pauses the active order unless `trafficOverride`; notice `FROZEN_GROUND`. | source-verified |

## End-to-end trace

`buildObservation` → `fields[].trafficabilityReason`, `workWearMultiplier`,
`terrainFuelUpliftPct`, `weedRisk`. Agent calls `start_work_order` →
`workWindowGateForOrder` (needs `isTrafficable(soil) || trafficOverride`) →
order. During work, `createMachinerySystem` computes `workWeatherContext`,
`weatherWearMultiplier`, `applyMachineWear`, and pauses when frozen/grounded.

## Verdict

**Partially functional (source-verified)**: the physics/gates are present; the
weed decision inputs are only fully published once a seedbank exists (F-01).
