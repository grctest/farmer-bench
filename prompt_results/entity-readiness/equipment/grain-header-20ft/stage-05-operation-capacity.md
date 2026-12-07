# Stage 05 - Operation and capacity

**Stage question:** Does a harvest work order bind a qualified operator and configured combine, queue with an actionable path when busy, consume the switch hours, and keep integer bushel accounting with an idempotent, rollback-safe completion?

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
| Operator/machine binding with queue path | src/farmbench/engine/scheduler/machine-capability.ts; scheduler/index.ts | source-verified | Confirmed |
| Switch hours consumed | src/farmbench/engine/machinery.ts#checkMachineConfigure (832); configure handler | source-verified | Confirmed |
| Integer bushel accounting | src/farmbench/engine/crop-completion-harvest.ts#harvestToInventory (1290+); harvest.ts | source-verified | Confirmed |
| Rejected order rolls back without crediting grain | src/farmbench/tools/registry-work-order-harvest.ts guards return `{ state, code }` | source-verified | Confirmed |
| Idempotent completion | src/farmbench/engine/scheduler/index.ts#applyCropWorkOrderCompletion (2495) | source-verified | Confirmed |

## Trace

create harvest order -> bind combine/operator -> queue if busy -> active -> progress -> applyCropWorkOrderCompletion -> harvestToInventory -> bin. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- The 6.1 m width and 8 kph rating set the harvest ceiling; the combine tank and operator hours are the binding constraints.
- A rejected order leaves cash and inventory unchanged.
