# 3. Best and worst field conditions (trafficability, mud, frost, wear, fuel)

## Scope

`applyMachineWear`, `weatherWearMultiplier`, `GROUNDED_CONDITION`/`machineGrounded`, the cold-season wear factor (4) vs warm (0.5), and `machineFuelBurnL` at 7 L/h against the 70 L tank.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` | `src/farmbench/engine/machinery.ts#applyMachineWear` (line 252) | source-verified | Pass (also folds loader overload uplift) |
| Mud (waterFraction ≥ 0.85) → ×2.5 | `machinery.ts#weatherWearMultiplier` (166); `MUD_WEAR_WATER_FRACTION=0.85`, `MUD_WEAR_MULTIPLIER=2.5` | source-verified | Pass |
| Frozen ground < 2 °C → ×1.6 | `weatherWearMultiplier`; `FROZEN_WORK_TEMPERATURE_C=2`, `FROZEN_WEAR_MULTIPLIER=1.6` | source-verified | Pass |
| Forced untrafficable → ×1.5 | `weatherWearMultiplier` `trafficOverride` × `FORCED_WORK_WEAR_MULTIPLIER=1.5` | source-verified | Pass |
| Cold-season `wearFactor` 4 vs warm 0.5 | `machinery-system.ts#createMachinerySystem` (`freezing ? COLD_WEAR_MULTIPLIER : 0.5`); `machinery.ts#COLD_WEAR_MULTIPLIER=4` | source-verified | Pass |
| Grounded (<40) stops impossible work | `machinery.ts#machineGrounded` (767) / `#GROUNDED_CONDITION` (640); `createMachinerySystem` halts wear + pauses the order; `machineCapabilityVerdict` refuses `MACHINE_OUT_OF_SERVICE` | source-verified | Pass |
| `machineFuelBurnL` debits 7 L/h from the tank | `machinery.ts#machineFuelBurnL` (1627); `machinery-system.ts` `fuelRateLPerHour` reads catalog 7 L/h; `fuelBurnAgainstReserve` | source-verified | Pass |
| Tank 70 L, usable floor 5 L | `equipment.json` `fuel_capacity_l: 70`; `machinery.ts#FUEL_TANK_RESERVE_L=5`; `catalogFuelStamp` / `scenario.ts` | source-verified | Pass |
| Conditions are sourced from persisted soil/weather, not caller labels | `machinery-system.ts#workWeatherContext` (167) reads `field.soil.waterMm/fieldCapacityMm`, `soil.temperatureC`, else generated weather; traffic override is an order field | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | No tool sets conditions. The agent sets only `trafficOverride` on a work order (`start_work_order`/`activate_work_order`) or a field-level `trafficOverride` effectData; the rest is read from persisted soil and generated weather. |
| Registration / availability | `createMachinerySystem` runs every tick in canonical order; `machineCapabilityVerdict` gates binding. |
| Handler / engine mutation | `createMachinerySystem` computes `weather = workWeatherContext(...)`, `freezing = isFreezingSeason(clock.day, weather.temperatureC)`, `wearFactor = (freezing ? 4 : 0.5) × fuelQuality × fouling`, `probability = machineBreakdownProbability(breakdownHazard(...))`. `applyMachineWear` subtracts `wearPoints` from condition and adds hours, recording `mudWorkHours` and `weatherWearDeltaPct` when the multiplier > 1. Fuel is drawn through `fuelBurnAgainstReserve`; a dry draw pauses the order. |
| Scheduler / Night caller | Every-phase machinery system tick; `grounded` and `frozenPaused` order pauses are posted in the same pass; scheduler dispatch uses the same `machineCapabilityVerdict` gate. |
| Persisted state & invariants | `machine.condition` (0..100), `engineHours`, `fuelTankL`, `mudWorkHours`, `weatherWearDeltaPct`, `appliedWearMultiplier`; invariant `assertConditions` bounds condition 0..100 and money/id sweeps. |
| Observation / alert | `get_machinery_status` exposes `mudWorkHours`, `weatherWearDeltaPct`, fuel reserve; notices `MACHINE_GROUNDED`, `FROZEN_GROUND`, fuel-dry pause reason; `get_observation` fuel reserve rows. |
| Ledger / NAV settlement | Wear recomputes `resaleValueCents` via `withRecomputedResale` (NAV drops through the machinery bucket). Fuel is charged when refuelled (yard/pump); burning itself is an inventory/NAV movement already booked at refuel. |
| Exact source symbol(s) | `engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#terrainFuelUplift`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`, `#COLD_WEAR_MULTIPLIER`; `engine/machinery-system.ts#createMachinerySystem`, `#workWeatherContext`. |

## Notes

- `weatherWearMultiplier` gives mud precedence over frozen (a wet 0 °C field is mud); a forced override multiplies either. `terrainFuelUplift` adds +15% mud / +5% frozen / +10% forced to the 7 L/h burn.
- The frozen-ground pause path in `createMachinerySystem` uses `soilTrafficabilityReason(field.soil) === 'frozen'` and does not charge wear on that tick; a disclosed `trafficOverride` continues with the ×1.5 wear.
- `applyMachineWear` caps per-pass wear at 5 condition points, so the cold factor (4) with a multi-hour pass still saturates at 5 — the worst-case per-tick loss is bounded.

## Stage status

**Fully functional** (source-verified): the full condition → wear/fuel → grounding → pause chain is live and state-derived. No runtime probe.
