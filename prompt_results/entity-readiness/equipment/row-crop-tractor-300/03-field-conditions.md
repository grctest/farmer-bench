# 3. Best and worst field conditions (trafficability, mud, frost, wear, fuel)

## Scope

Best: dry trafficable field in the 500 L tank radius. Worst: mud (water fraction >= 0.85, x2.5 wear), frozen ground (< 2 C, x1.6), or forced untrafficable ground (x1.5). Verify the wear formula, cold-season wear factor and grounding and the 26 L/h fuel burn.

## Evidence matrix

| Gate | Tool / action | Engine symbol | Predicate / branch | Persisted state | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| Mud / frost / forced multiplier | `start_work_order` (`trafficOverride`), Night wear | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | waterFraction >= 0.85 -> 2.5; freezing or t < 2 C -> 1.6; `trafficOverride` -> x1.5; rounded to 4 dp | `mudWorkHours`, `weatherWearDeltaPct` | — | — | `source-verified` |
| Wear arithmetic | work-order progress (`machinery-system`) | `applyMachineWear` | `wearPoints = min(5, max(0,hours) x wearFactor x 0.1 x multiplier x (1+loaderOverload))`; condition floored at 0; engine hours add | `condition`, `engineHours`, `resaleValueCents` recomputed via `withRecomputedResale` | `get_machinery_status.condition` | NAV follows condition | `source-verified` |
| Cold-season wear factor | Night wear | `COLD_WEAR_MULTIPLIER` 4 vs warm 0.5 in `machinery-system.ts` | `wearFactor = (freezing ? 4 : 0.5) x fuelQuality x fouling` | `appliedWearMultiplier` when freezing | — | — | `source-verified` |
| Grounding | `activate_work_order` / dispatch | `machineGrounded`, `GROUNDED_CONDITION` 40 | condition < 40 -> `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`, enabling `repair_machine`); `machineWorkRateFactor` returns 0 below 40 | — | `MACHINE_GROUNDED` notice once per order | — | `source-verified` |
| Fuel burn | `start_work_order` dispatch | `machineFuelBurnL` + `fuelRateLPerHour` | catalog `fuel_l_per_hour` 26 x hours x (1 + calibration + terrain + quality uplifts), rounded to 2 dp | `fuelTankL` drawn via `fuelBurnAgainstReserve` (5 L floor) | low reserve / dry notices | fuel in inventory value; no cash at burn | `source-verified` |
| Frozen-ground pause | dispatch | `settleFieldWeatherAndSoil` / `soilTrafficabilityReason` | paused order gets `FROZEN_GROUND` unless `trafficOverride`; forced work pays the x1.5 wear and +10% fuel uplift | order paused by `operator` | `FROZEN_GROUND` notice | — | `source-verified` |

## Derived arithmetic

- Dry, warm: 26 L/h; a 10 h pass = 260 L, within the 500 L tank (usable 495 L).
- Muddy warm: wear multiplier 2.5 (x2.5 condition points), fuel uplift 15%.
- Forced untrafficable: 2.5 x 1.5 = 3.75 wear multiplier, fuel uplift 15% + 10% = 25%.
- Frozen: wear multiplier 1.6 in-season, and the cold seasonal factor (4) applies at Night.

## Stage verdict

**Fully functional (source-verified)** — the best/worst condition model is present and consequential in persisted wear, fuel and work pauses.
