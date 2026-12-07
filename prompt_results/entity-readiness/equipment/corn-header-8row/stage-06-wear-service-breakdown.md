# Stage 06 - Wear, service and breakdown

**Stage question:** Does the header degrade with use, does its own cutterbar hazard consult condition, does grounding remove it from capacity, and is the service/imminent-failure alert observable?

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
| Header wear persists hours/condition | src/farmbench/engine/machinery.ts#applyMachineWear (276) | source-verified | Confirmed |
| Header breakage hazard uses header hours and condition | src/farmbench/engine/machinery.ts#headerBreakageHazard (346), #isHeaderMachine (333) | source-verified | Confirmed |
| Grounding removes the header from binding | src/farmbench/engine/scheduler/machine-capability.ts (218); machinery.ts#machineGrounded (705) | source-verified | Confirmed |
| Service clocks and notices | src/farmbench/engine/machinery.ts#machineHoursUntilService (257); machinery-system.ts#runScheduledMaintenance (2614) | source-verified | Confirmed |
| Condition is observable with an imminent-service alert | src/farmbench/engine/observe.ts#buildObservation | source-verified | Confirmed |

## Trace

Night work tick -> header hours -> headerBreakageHazard -> roll -> outOfService -> order pause -> repair. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- Headers roll their own cutterbar/strike curve instead of the power-unit hazard, so header-only neglect breaks the header behind a serviced combine.
- The combine-plus-header fuel load is borne by the combine power unit; the header carries no tank.
