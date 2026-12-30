# 3. Best and worst field conditions (trafficability, mud, frost, wear, fuel)

## Scope

Dry field baseline vs mud (water ≥ 0.85), frost (< 2 °C), forced untrafficable work, grounding and the 14 L/h / 250 L fuel draw.

## Trace

| Gate | Public tool/action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Weather context | work order progress | scheduler | `workWeatherContext` | reads field water fraction / soil temperature / trafficOverride | Night tick uses same context | — | — | — | `engine/machinery-system.ts` | source-verified |
| Mud | work order progress | — | `weatherWearMultiplier` | water ≥ 0.85 → ×2.5 | — | `mudWorkHours`, `weatherWearDeltaPct` persisted | — | — | `engine/machinery.ts#weatherWearMultiplier` | source-verified |
| Frost | work order progress | — | `weatherWearMultiplier` | temp < 2 °C → ×1.6; cold-season `wearFactor` = 4 (`COLD_WEAR_MULTIPLIER`) vs warm 0.5 | — | `appliedWearMultiplier` stamped | — | — | `weatherWearMultiplier`, `COLD_WEAR_MULTIPLIER` | source-verified |
| Forced work | work order with trafficOverride | — | `weatherWearMultiplier` | ×1.5 on top of mud/frost | — | — | — | — | `weatherWearMultiplier` | source-verified |
| Wear formula | Night machinery pass | — | `applyMachineWear` | `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)`; condition decrease; resale recomputed | Night | `condition`, `resaleValueCents`, `engineHours`, `mudWorkHours` | — | NAV via `withRecomputedResale` | `engine/machinery.ts#applyMachineWear` | source-verified |
| Grounding | work order activation / progress | scheduler | `machineGrounded` | condition < 40 (`GROUNDED_CONDITION`) → work refused; `machineWorkRateFactor` 0 below threshold | Night pauses bound orders and posts `MACHINE_GROUNDED` | `outOfService` / pause reason persisted | notice + enabling `repair_machine` | — | `machineGrounded`, `GROUNDED_CONDITION` | source-verified |
| Fuel burn | work order progress | — | `machineFuelBurnL` | `hours × rateLPerHour × (1 + uplifts)`; 14 L/h from catalog; tank 250 L | `fuelBurnAgainstReserve` stops at 5 L reserve; dry pauses order and posts `FUEL_RESERVE_LOW` | `fuelTankL` persisted | low-reserve alert | no cash on burn (inventory booked at refuel) | `engine/machinery.ts#machineFuelBurnL` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Mud ×2.5, frost ×1.6, forced ×1.5 | source-verified | `weatherWearMultiplier` |
| Cold `wearFactor` 4 vs warm 0.5 | source-verified | `COLD_WEAR_MULTIPLIER`, guard in `machinery-system.ts` |
| Wear formula exact | source-verified | `applyMachineWear` |
| Grounding at 40 stops work | source-verified | `machineGrounded`, `GROUNDED_CONDITION` |
| 14 L/h burn, 5 L reserve | source-verified | `machineFuelBurnL`, `FUEL_TANK_RESERVE_L` |

## Stage verdict

**Fully functional** (source-verified) — all four condition multipliers, the wear equation and the fuel/grounding gates are present and consumed at work time.
