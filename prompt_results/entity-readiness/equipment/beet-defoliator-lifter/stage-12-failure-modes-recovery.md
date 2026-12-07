# Stage 12 - Failure modes and recovery

**Stage question:** Does each forced guard (lead, scope, no seed, mud, frost, unqualified operator, dry tank, grounded, overdue service, cold start, rejected quote/sale) return a specific non-destructive code with an enabling tool, and do invariants hold?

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
| Specific codes for each guard | src/farmbench/tools/registry/machinery.ts; tool-codes.ts | source-verified | Confirmed |
| Post-invoke invariant check | src/farmbench/runner/dispatcher.ts; src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Confirmed |
| Non-destructive rejection leaves state unchanged | handler return `{ state, code }` before mutation; registry/machinery.ts | source-verified | Confirmed |
| Tier qualification for T2/T3 with a certify path | src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor (38); TIER_NOT_QUALIFIED | source-verified | Confirmed |

## Trace

invokeTool -> validate/normalize -> handler guard -> { state, code, data.enablingTool } -> dispatcher post-invoke invariants. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- Each guard returns before any state mutation, and the rejection data names the next enabling tool.
- No path that mints cash, duplicates the asset or half-applies the operation was found in the handlers read.
