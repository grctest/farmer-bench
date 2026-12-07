# Stage 06 - Wear, service and breakdown

**Stage question:** Does `applyMachineWear` add `min(5, hours x wearFactor x 0.1 x weatherWearMultiplier)` per planting event; is service due at 100 h or 500 km; is `breakdownHazard` as published and capped; does `machineWorkRateFactor` reduce real acres?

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
| Wear formula | `src/farmbench/engine/machinery.ts#applyMachineWear` (lines 276-306) | source-verified | Confirmed |
| Cold wear multiplier 4 | `#COLD_WEAR_MULTIPLIER` (line 181) | source-verified | Prompt drift (Low) |
| Service 100 h | `#machineHoursUntilService` (lines 257-264) | source-verified | Confirmed |
| 500 km | `#MACHINE_SERVICE_DISTANCE_KM`, `#machineServiceOverdue` | source-verified | Confirmed |
| Breakdown hazard and cap | `#breakdownHazard` (lines 317-327) | source-verified | Confirmed |
| Work-rate factor reduces acres | `#machineWorkRateFactor` (lines 374-381); `scheduler/index.ts` line 1030 | source-verified | Confirmed |

## Trace

Planting event -> `applyMachineWear` -> condition down. Night -> hazard roll -> breakdown notice. Active order -> `machineWorkRateFactor(condition)` multiplies productive hours.

## Source-verified specifics and gaps

- Degraded condition reduces completed acres, not just a display field (source-verified).
- The cold-season multiplier differs from the prompt's wording (Low).
