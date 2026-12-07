# Stage 08 - Repair and parts

**Stage question:** Do `repairQuoteCents` and `repairDowntimeDays` price parts, downtime, express and yard repair; is the repair path exposed with an exact schema; and does a rejected quote consume nothing while a completed repair restores condition/hours?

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
| Repair quote from the machine value and condition gain, express x1.5 | src/farmbench/engine/machinery.ts#repairQuoteCents (1025), #dealerRepairQuoteCents (1045), #REPAIR_EXPRESS_MULTIPLIER (977) | source-verified | Confirmed |
| Downtime 2 or 4 days, parts delay, express -1, yard -1 | src/farmbench/engine/machinery.ts#repairDowntimeDays (994), #repairPartsDelayDays (980) | source-verified | Confirmed |
| repair_machine and repair_structure are registered | src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries (43) | source-verified | Confirmed |
| Idempotent repair completion prevents a double condition mint | src/farmbench/engine/machinery.ts#repairCompletionKey (2410), #applyIdempotentRepair (2445) | source-verified | Confirmed |
| Repair completes on the Night pass | src/farmbench/engine/machinery-system.ts#completeReadyRepairs (1034) | source-verified | Confirmed |

## Trace

repair_machine -> quote -> ledger debit -> workshop job -> completeReadyRepairs -> condition/resale write -> grounded cleared. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- Peak-season parts delay, express premium and yard discount are all state-derived, not caller-supplied.
- A rejected or invalid quote returns a code without a ledger posting; the idempotency key blocks a second claim in the same tick.
