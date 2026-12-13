# Stage 4: Best and worst field conditions

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Weather wear input | `src/farmbench/engine/machinery.ts#MachineWeatherContext` + `#weatherWearMultiplier` (`machinery.ts:184-241`): mud ×2.5, frozen ×1.6, forced work ×1.5 (multiplicative), rounded to 4 dp. |
| Terrain fuel | `src/farmbench/engine/machinery.ts#terrainFuelUplift`: mud +15%, frozen +5%, forced +10%. |
| Work context | `src/farmbench/engine/machinery-system.ts#workWeatherContext` (`machinery-system.ts:157`) derives water fraction, temperature and trafficability from the field's persisted soil on the Night wear pass. |
| Cold-season wear | `src/farmbench/engine/machinery-system.ts:453-456`: `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5) × (1 + fuelQualityUpliftPct)`. |
| Grounding | `src/farmbench/engine/machinery.ts#machineGrounded` (`machinery.ts:758-760`): condition < 40. |
| Rate by condition | `src/farmbench/engine/machinery.ts#machineWorkRateFactor` (`machinery.ts:427-434`): 1 at ≥70, 0.8-0.9 in 40-69, 0 below 40. |
| Trafficability | `src/farmbench/engine/soil.ts#soilTrafficabilityReason` (`soil.ts:464-474`): `frozen` below 2 °C, `saturated` at the published water/pore thresholds, else `trafficable`; `#isTrafficable` (`soil.ts:677`). |
| Frozen pause | `createMachinerySystem` pauses an active order when the field is `frozen` unless an explicit `trafficOverride` was recorded (`machinery-system.ts:282-322`, `FROZEN_GROUND` notice). |
| Wet/frozen completion penalty | `src/farmbench/engine/crop-operations.ts:2041-2094`: saturated soil adds 0.05 compaction, frozen adds 0.03, and a `STONE_PICK_POOR_CONDITION` notice names `manage_work_windows`. |
| Observation before commit | `src/farmbench/engine/observe-views.ts:2867-2880` publishes `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick`, `stoneBruiseRiskAfterPickPct`. |
| Persisted state | `field.soil`, `field.compaction`, `field.stoneLoad`, `machine.condition`, `machine.mudWorkHours`, `machine.weatherWearDeltaPct`. |
| Ledger / NAV | Wear lowers condition and resale through `withRecomputedResale`; no direct cash. |
| Evidence class | source-verified. |

## Assessment

Best ground is a trafficable field whose stone load exceeds the crop ceiling:
the pass removes a class and the observation shows the before/after bruise
risk. Worst ground is wet or frozen: wear multiplies by 2.5 or 1.6 (and fuel by
15% or 5%), a frozen field pauses the order, and a completed pass on saturated
or frozen soil still removes the stone class but adds compaction. Grounded
condition (< 40) stops both rate and binding.

The wear multiplier and the completion penalty read the same persisted soil
but through different representations (plant-available water fraction vs
saturation). They agree in direction; the brief's "×1.5 forced" is the
`trafficOverride` path and is only reachable when the agent explicitly records
the override on the order.

## Gaps

None material. The brief's cold-season `wearFactor 2` differs from the source
value 4; recorded as **COLD-WEAR-VALUE** in stage 7.
