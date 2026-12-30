# 3. Best and worst field conditions (trafficability, mud, frost, wear, fuel)

## Scope

Best: dry, firm route inside the 300 L tank radius. Worst: mud (water fraction ≥ 0.85,
wear ×2.5), frozen ground < 2 °C (×1.6), forced untrafficable approach (×1.5). Verify
`applyMachineWear`, the cold `wearFactor` 4 vs warm 0.5, grounding, and distance fuel at
0.35 L/km.

## Evidence matrix

| Stage gate | Public tool / symbol | Exact source | Handler | State mutation | Observation / ledger | Evidence |
|---|---|---|---|---|---|---|
| Weather wear multiplier | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | `MUD_WEAR_MULTIPLIER = 2.5` (water ≥ 0.85), `FROZEN_WEAR_MULTIPLIER = 1.6` (< 2 °C), `FORCED_WORK_WEAR_MULTIPLIER = 1.5` | `applyMachineWear` | — | `weatherWearDeltaPct`, `mudWorkHours` | source-verified |
| Wear formula | `src/farmbench/engine/machinery.ts#applyMachineWear` | `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overload))` | tick & completion | `condition -= wearPoints`, `engineHours += hours`, resale recomputed | grounded at ≤ 40 | source-verified |
| Cold vs warm wear factor | `src/farmbench/engine/machinery-system.ts:471` | `freezing ? COLD_WEAR_MULTIPLIER (4) : 0.5` | machinery Night/tick | `appliedWearMultiplier` | published in status | source-verified |
| Grounding | `src/farmbench/engine/machinery.ts#machineGrounded` / `GROUNDED_CONDITION = 40` | condition ≤ 40 stops work | `machineCapabilityVerdict`, `machineWorkRateFactor` | work paused | `MACHINE_GROUNDED` notice, `enablingTool: repair_machine` | source-verified |
| Tank & reserves | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `FUEL_TANK_RESERVE_L = 5` | tank never drawn below 5 L; `dry` stalls order | machinery tick | `fuelTankL` decremented; `dry` → `FUEL_EMPTY` | `FUEL_RESERVE_LOW` observation | source-verified |
| Distance fuel | `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`; `src/farmbench/engine/machinery.ts#machineFuelBurnL` | `fuel_l_per_km: 0.35`; uses `chargedRoadKm(order)` when an order exists | machinery tick | tank draw | **defect F-GT-01**: field-plan distance, not destination distance | source-verified |
| Trafficability | `src/farmbench/engine/machinery-system.ts#workWeatherContext` | `waterFraction`, `temperatureC`, `trafficOverride` from field soil/weather | tick | wear/fuel uplift | — | source-verified |

## Trace

- `weatherWearMultiplier` returns 1 with no context, 2.5 for mud, 1.6 for frozen ground, and
  multiplies by 1.5 when the operator forces untrafficable ground. `terrainFuelUplift` adds
  +0.15 (mud), +0.05 (frozen), +0.10 (forced) to the burn share.
- The tick computes `wearFactor = freezing ? 4 : 0.5` per machine; `applyMachineWear` then
  applies the published formula, caps at 5 condition points per tick, updates engine hours
  and recomputes resale via `withRecomputedResale`.
- A grounded machine (condition ≤ 40) cannot bind or progress; `machineWorkRateFactor`
  returns 0 below `GROUNDED_CONDITION`.
- Fuel is drawn from the tank above the 5 L reserve by `fuelBurnAgainstReserve`; a dry draw
  stalls the order instead of accruing wear/hours.

## Status

- Evidence: `source-verified`; runtime not probed.
- Outcome: **Partially functional**. Weather wear, cold/warm factors, grounding and tank
  reserve are fully wired; the distance fuel path is defective when an active haul order
  exists (F-GT-01).
- Best vs worst: dry/warm 0.5 wear factor; mud+forced = 2.5×1.5 = 3.75; cold = 4; combined
  with the `min(5, …)` cap, a long cold muddy haul saturates the per-tick condition loss.

