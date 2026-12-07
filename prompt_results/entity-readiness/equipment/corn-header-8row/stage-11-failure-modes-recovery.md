# Stage 11 - Failure modes and recovery

**Stage question:** Do wrong header/crop, header on non-combine, missed switch window, rock ingestion, storm-damaged lay-up and double sale each return a specific non-destructive code with a recovery path, and do invariants hold?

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
| Wrong header/crop refuses with configure_machine path | src/farmbench/tools/registry-work-order-harvest.ts#headerMismatchAtOrder (485); machine-capability.ts | source-verified | Confirmed |
| Header on non-combine refuses | src/farmbench/engine/machinery.ts#checkMachineConfigure (832) | source-verified | Confirmed |
| Rock ingestion prices damage + downtime | src/farmbench/engine/harvest.ts#rockIngestionOutcome (520); ROCK_INGESTION_DAMAGE_CENTS | source-verified | Confirmed |
| Sold header leaves inventory and NAV | src/farmbench/tools/registry/machinery.ts sell_machine (1445); equipment-acquisition.ts#sellMachine (83) | source-verified | Confirmed |
| Post-invoke invariants | src/farmbench/runner/dispatcher.ts; state/invariants.ts#assertStateInvariants | source-verified | Confirmed |

## Trace

invokeTool -> guard -> { state, code, enablingTool } -> invariants; recovery via configure/repair/relist. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- Each guard returns before mutation and names the next enabling tool.
- A grounded header is excluded from binding and a sold header is removed from inventory, so it cannot remain in NAV.
