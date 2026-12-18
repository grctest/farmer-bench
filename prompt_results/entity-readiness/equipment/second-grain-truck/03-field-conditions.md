# Stage 3: Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Wear/fuel/grounding are engine authorities with no separate tool; exposed indirectly via status and observations. |
| Reachable | PASS | Weather/soil context flows from `workWeatherContext` into wear and fuel at each progressed order. |
| Executed | PASS | `createMachinerySystem` applies wear, grounding and fuel on every active machine tick. |
| Effective | PASS | Condition, engine hours, odometer, tank and weather deltas persist per truck ID. |
| Observable and recoverable | PASS | `mudWorkHours`, `weatherWearDeltaPct`, `appliedWearMultiplier`, `grounded`, `lowFuelReserve` published. |
| Settled and durable | PASS | `withRecomputedResale` keeps resale synced to condition; `assertStateInvariants` checks machine money. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; provisional weight/distance bases flagged separately. |

## Complete trace

- **Public tool/action and schema.** No dedicated field-condition tool for a truck; `get_machinery_status` (machinery.ts tools 638–825) publishes `mudWorkHours`, `weatherWearDeltaPct`, `grounded`, `fuelTankL`, `lowFuelReserve`, `coldStartRiskPct`.
- **Handler / engine mutation.** `src/farmbench/engine/machinery.ts#applyMachineWear` (265–295) computes `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1 + loaderOverloadUplift))` — exactly the published formula. `#weatherWearMultiplier` (179–202): mud at water ≥0.85 → 2.5, frozen below 2 °C → 1.6, forced override → ×1.5; warm base 1. `#terrainFuelUplift` (205–224): mud +15%, frozen +5%, forced +10%.
- **Scheduler/Night caller.** `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (258+): `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5) × (1 + fuelQualityUpliftPct(machine))` (438–440), with `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts`, 167); breakdown, wear, tank draw and order pause at 400–529; odometer every phase (671).
- **Grounding.** `src/farmbench/engine/machinery.ts#machineGrounded` (722–724) = `condition < GROUNDED_CONDITION` (40, line 651); `machineWorkRateFactor` returns 0 below 40, and the machinery system pauses grounded orders (`machinery-system.ts`, 541–552).
- **Distance fuel.** `src/farmbench/engine/machinery-system.ts#roadHaulBurnL` (792–827) = `distanceKm × rate(0.35 L/km) × loads × (1+terrainUplift)`; `chargedRoadKm` (829–838) uses incremental distance (`total − remaining − alreadyCharged`). `src/farmbench/engine/machinery.ts#machineFuelBurnL` (1552–1583) is the hours-based path for other operations.
- **Persisted state/invariants.** Condition and `engineHours` written via `withRecomputedResale` (machinery.ts 561–574); `fuelTankL` from `fuelBurnAgainstReserve` (1493–1513), which respects the 5 L reserve; invariants bound machine resale (invariants.ts 1568–1574).
- **Observation/alert.** `weatherWearDeltaPct`, `mudWorkHours`, `appliedWearMultiplier`, `lowReserve`, `FUEL_RESERVE_LOW` alert code (`machinery.ts#lowFuelReserveObservation`, 1470–1486).
- **Ledger/NAV settlement.** Fuel is debited to `fuel` and credited to `inventory` through `src/farmbench/engine/machinery.ts#fuelConsumptionPosting` (1345–1375) and the yard draw ledger in `refuel` (machinery-logistics.ts 1079–1098).
- **Exact source symbols.** `src/farmbench/engine/machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#terrainFuelUplift`, `#COLD_WEAR_MULTIPLIER`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#machineFuelBurnL`, `#fuelBurnAgainstReserve`; `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`, `#chargedRoadKm`, `#createMachinerySystem`.

## Entity-specific checks

- Wear, hours and odometer are keyed by `machineId`, so grounding or wearing the second truck leaves the first untouched (machinery-system.ts maps over `state.machinery.machines` and writes only the affected record).
- Two trucks double the fuel line: each work order's `roadHaulBurnL` is computed from its own machine's catalog rate and `loads`, and each tank is drawn independently. Truck tank filled at purchase via `catalogFuelStamp` (`machinery.ts` tools 1227; resolved truck-tank caveat).
- Worst case is computed, not cosmetic: mud/frozen/forced multipliers change condition, resale and published `mudWorkHours`; grounding blocks work at the scheduler level.
- **Open caveat (TR2-DIST-FUEL-BASIS, Low):** the one-way distance basis (`recordedHaulDistanceKmBasis`/`HAUL_DISTANCE_KM`, crop-haul.ts 353–365 and logistics.ts 194–203) is provisional; no return-leg or per-truck route model exists.
- **Open caveat (TR2-PAYLOAD-WEIGHT-DEFAULT, Low):** `DEFAULT_BUSHEL_WEIGHT_LB = 56` (`src/farmbench/engine/elevator.ts#DEFAULT_BUSHEL_WEIGHT_LB`, line 40) is a corn default applied to all loads; `publishedTestWeightBandForCrop` (`src/farmbench/engine/crop-quality.ts`, 2669) is not consulted by `truckCapacityBu`/`haulComplianceVerdict`.

## Findings

- No blocker at this stage. Two Low caveats (TR2-DIST-FUEL-BASIS, TR2-PAYLOAD-WEIGHT-DEFAULT) are carried to `findings-and-fixes.md`.

Back to the [pack index](README.md).
