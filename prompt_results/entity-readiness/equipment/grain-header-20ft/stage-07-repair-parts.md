# Stage 07 - Repair and parts

**Stage question:** Does repair restore condition and clear grounding for a real price and delay, is the path exposed for a combine-mounted header, and does a second claim fail safely?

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
| Repair downtime from persisted damage | src/farmbench/engine/machinery.ts#repairDowntimeDays (994) | source-verified | Confirmed |
| Header repair is `repair_machine` in repairToolEntries | src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries (43) | source-verified | Confirmed |
| repairStructureToolEntries is structure-only | src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries (588) | source-verified | Drift (Low) |
| Parts/labour debited once | repair_machine handler; ledger | source-verified | Confirmed |
| Second claim in a tick fails safely | src/farmbench/engine/machinery.ts#repairCompletionKey (2410), #applyIdempotentRepair (2445) | source-verified | Confirmed |

## Trace

repair_machine -> quote -> ledger -> workshop job -> Night completeReadyRepairs -> condition/grounded cleared. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- The prompt names `repairStructureToolEntries` as the header repair path, but that filtered list is structure-only; the header is repaired by `repair_machine` from the same `repairToolEntries` array, so the capability exists under a different symbol (Low prompt drift).
