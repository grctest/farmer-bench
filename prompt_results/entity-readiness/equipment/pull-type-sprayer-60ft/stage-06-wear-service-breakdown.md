# Stage 06 - Wear, service and breakdown

**Stage question:** Does wear follow the published formula; is service due at 100 h or 500 km; is hazard as published; does a degraded work-rate reduce real acres sprayed and therefore real pest control?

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
| Work rate reduces acres | `#machineWorkRateFactor` (374-381); `scheduler/index.ts` (1030) | source-verified | Confirmed |

## Trace

Spraying -> wear -> condition. Night -> hazard. Order -> work-rate factor x hours -> acres sprayed -> efficacy.

## Source-verified specifics and gaps

- Degraded condition reduces sprayed acres and thus pest control (source-verified). Only the cold-multiplier wording drifts (Low).
