# Stage 06 - Wear, service and breakdown

**Stage question:** Does wear follow the published formula; is service due at 100 h or 500 km; is breakdown hazard as published; does a degraded 0.8 factor at 9 ac/h represent a large real loss?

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
| Wear formula | `src/farmbench/engine/machinery.ts#applyMachineWear` (276-306) | source-verified | Confirmed |
| Cold multiplier 4 | `#COLD_WEAR_MULTIPLIER` (181) | source-verified | Prompt drift (Low) |
| Service clocks | `#machineHoursUntilService` (257-264), `#machineServiceOverdue` (730-738) | source-verified | Confirmed |
| Hazard and cap | `#breakdownHazard` (317-327) | source-verified | Confirmed |
| Work rate reduces acres | `#machineWorkRateFactor` (374-381) | source-verified | Confirmed |

## Trace

Planting -> wear -> condition. Night -> hazard. Order -> work-rate factor x hours.

## Source-verified specifics and gaps

- At 9 ac/h a 0.8 factor is a materially larger acreage loss than on the 8-row unit because the rate is higher; the mechanic is the same shared code (source-verified). The cold-season multiplier wording is the only drift (Low).
