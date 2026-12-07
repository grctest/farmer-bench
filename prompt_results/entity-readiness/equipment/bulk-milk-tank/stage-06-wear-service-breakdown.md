# Stage 06 - Wear, service and breakdown

**Stage question:** Does `applyMachineWear` add `min(5, hours x wearFactor x 0.1 x weatherWearMultiplier)`; is service due at 100 h or 500 km; is `breakdownHazard` capped as published; does a degrading tank cool less well through `machineWorkRateFactor` and `machineGrounded`?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Wear = min(5, hours*factor*0.1*weather) | `src/farmbench/engine/machinery.ts#applyMachineWear` (lines 276-306) | source-verified | Confirmed |
| Cold wear multiplier 4 (not 2 vs 0.5) | `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` (line 181) | source-verified | Prompt drift (Low) |
| Service interval 100 h | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#machineHoursUntilService` (lines 252-264) | source-verified | Confirmed |
| 500 km odometer service | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM`, `#machineServiceOverdue` (lines 642, 730-738) | source-verified | Confirmed |
| Breakdown hazard formula and 0.25 standalone cap | `src/farmbench/engine/machinery.ts#breakdownHazard` (lines 317-327) | source-verified | Confirmed |
| Combined Night cap 0.6 | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (comment at 308-315 of machinery.ts; hazard roll in system) | source-verified | Confirmed |
| Work-rate factor 1 / 0.8-0.9 / 0 below 40 | `src/farmbench/engine/machinery.ts#machineWorkRateFactor` (lines 374-381), `#GROUNDED_CONDITION` (636) | source-verified | Confirmed |
| Condition reaches cooling math | `src/farmbench/engine/dairy-operations.ts#bulkTankCoolerCapacityCPerTick` (line 475 `machineWorkRateFactor(tank.condition)`) | source-verified | Confirmed |
| Grounded tank is unserviceable | `src/farmbench/engine/dairy-operations.ts#bulkTankServiceable` (line 457) | source-verified | Confirmed |

## Trace

Each operating cycle -> `applyMachineWear` -> condition down -> `withRecomputedResale`. Night -> `breakdownHazard` + neglect uplift, capped 0.6 -> break/fire notices. Cooling: `bulkTankCoolerCapacityCPerTick` multiplies the base capacity by `machineWorkRateFactor(condition)` and zeroes it when grounded/out of service.

## Source-verified specifics and gaps

- Condition genuinely reaches cooling: a tank at 40-69 condition cools at 0.8-0.9 and a tank below 40 contributes zero capacity (source-verified).
- The published cold-season multiplier is `COLD_WEAR_MULTIPLIER = 4`, not the prompt's "2 against 0.5". This is a documentation/prompt drift, not a defect (Low).
