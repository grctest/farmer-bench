# Stage 5 — Field conditions and wear

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe. Mud/frost/forced-site wear and fuel factors apply to `skid_loader_forks` as a machine record, and the 5 L/h burn from a 70 L tank is debited against the correct machine.

Lawful wear authorities: `src/farmbench/engine/machinery.ts` — `MUD_WEAR_WATER_FRACTION = 0.85`, `FROZEN_WORK_TEMPERATURE_C = 2`, `MUD_WEAR_MULTIPLIER = 2.5`, `FROZEN_WEAR_MULTIPLIER = 1.6`, `COLD_WEAR_MULTIPLIER = 4` (line 167), `MUD_FUEL_UPLIFT = 0.15`, `FROZEN_FUEL_UPLIFT = 0.05`, `FORCED_WORK_WEAR_MULTIPLIER = 1.5`, `FORCED_WORK_FUEL_UPLIFT = 0.1` (line 158–175). `weatherWearMultiplier` (line 179–202) and `terrainFuelUplift` (line 205–224) bound those from persisted soil water/temperature/trafficOverride. `applyMachineWear` (line 265–295) applies `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1 + overloadUplift))`, routes the condition write through `withRecomputedResale` (line 561), advances `engineHours` from null→hours or +hours, and stamps `mudWorkHours`/`weatherWearDeltaPct` when multiplier > 1. `machineWorkRateFactor` returns 0 below `GROUNDED_CONDITION = 40` (line 375–382, 651). `machineGrounded` (line 722) gates binding.

Night/pass wiring: `src/farmbench/engine/machinery-system.ts#createMachinerySystem` builds per-machine weather from `workWeatherContext` (field soil temperature/water, `trafficOverride` from order), computes `freezing = isFreezingSeason(day, temperatureC)` and `coldRisk = coldStartFailureRisk(winterDiesel, freezing)` (line 367–373), `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5) × (1 + fuelQualityUpliftPct(machine))` (line 438–440), then `applyMachineWear(machine,{hours, wearFactor, weather})` on both breakdown (line 497) and normal (line 518) paths. `applyMachineOdometer(next, clock)` runs unconditionally on every phase (line 671), so the 500 km clock is reachable in all rulesets (F-EQ-02 resolved). `machineLaidUpForYear` and `reposessExpiredLeases` run at Night (line 676–683).

Fuel: forks catalog row has `fuel_l_per_hour: null` and `fuel_capacity_l: null`, but `loaderFuelStamp` (`tools/registry/machinery.ts:136–151`) stamps `fuelCapacityL = fuelTankL = defaultFuelCapacityL('loader') = 70` and `winterDiesel: false` on every loader-family acquisition. `fuelRateLPerHour` (`machinery-system.ts:767–786`) falls back to `FALLBACK_BURN_L_PER_H.loader = 5` (line 146–152) when the catalog rate is null, so burn is 5 L/h. `workOrderFuelBurnL` (line 873–923) computes litres from `machineFuelBurnL(hours, 5, uplift, terrainUplift)` and is called by the scheduler at `scheduler/index.ts:2556–2567`; `postWorkOrderCosts` (line 2127–2199) debits `fuel`/`repairs` and credits `inventory` for on-board-fuel machines. The machine is located by `order.machineId` (`scheduler/index.ts:2142–2148`, `machinery-system.ts:876–878`), so fuel is charged against the forks record that is actually bound, not the base loader. `fuelBurnAgainstReserve` (line 413–420) pauses the order with reason `machine refuel — tank dry` when the tank draws below reserve (line 588–600); `lowFuelReserveObservation` feeds observation.

Trafficability: `start_work_order` refuses `FIELD_NOT_TRAFFICABLE` on a non-trafficable field (`registry-work-order-harvest.ts:299/686`, `registry-work-order-planting.ts:893`); Night freezes pause orders with `FROZEN_GROUND` notice (`machinery-system.ts:626–637`); `trafficOverride` is state-derived and priced via `forcedWorkWeatherContext`.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | wear/weather/fuel constant helpers exported; no dedicated tool needed (engine-owned) |
| Reachable | PASS | a bound construct order on a wet/frozen/forced field feeds `workWeatherContext` |
| Executed | PASS | scheduler and Night system call `machineFuelBurnL`/`applyMachineWear` on the bound machine id |
| Effective | PASS | condition, engineHours, resale, mudWorkHours, fuelTankL and ledger fuel/repairs all change |
| Observable and recoverable | PASS | `mudWorkHours`, `weatherWearDeltaPct`, low-fuel/dry notices + `refuel`; grounded → `repair_machine` |
| Settled and durable | PASS | resale recomputed on stable fullConditionValueCents; ledger balanced; invariants at effect/tick boundaries |
| Repeatable and economical | NOT VERIFIED | source-only; no fixed-seed run; economics reported separately |

## Trace

`createOperationWorkOrder`/`activate_work_order` → scheduler phase advance → `workOrderFuelBurnL` (`machinery-system.ts#workOrderFuelBurnL`) with `fuelRateLPerHour = 5` → `postWorkOrderCosts` → ledger/inventory → Night `createMachinerySystem` → `workWeatherContext` → `weatherWearMultiplier`/`loaderOverloadWearUpliftPct` → `applyMachineWear` → `withRecomputedResale` → `machineFuelBurnL`/`fuelBurnAgainstReserve` → notices + `assertStateInvariants` → `get_machinery_status`. Evidence class: **source-verified**.

Back to the [pack index](README.md).
