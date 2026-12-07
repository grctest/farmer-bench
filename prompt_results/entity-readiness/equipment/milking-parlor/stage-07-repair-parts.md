# Stage 7 - Repair and parts

## Stage question

Do `repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` yield the published downtime and parts delay; is express 1.5x and yard half cash with skill >= 0.5 and 4 crew-hours; does a rejected repair debit nothing; is no cow milked while downtime is active; and do the quote and condition change post once?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Downtime formula | `src/farmbench/engine/machinery.ts:994-1022` | source-verified | Confirmed |
| Express multiplier | `machinery.ts:977`, `:1025-1037` | source-verified | Confirmed |
| Repair tool | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | source-verified | Confirmed |
| Downtime blocks milking | `registry-livestock.ts:1450-1465` (`outOfService`); `machinery-system.ts:1035-1055` | source-verified | Confirmed |
| One ledger posting | `machinery-repair.ts:350-390` | source-verified | Confirmed |
| Rejected repair no debit | early returns before posting | source-verified | Confirmed |

## Full trace

1. **Public tool** - `repair_machine`.
2. **Schema** - `machineId`, `conditionGain`, `express`, `vendor`.
3. **Handler** - repair entry.
4. **Engine mutation** - condition, `readyTick`, parts.
5. **Scheduler/Night** - ready repairs.
6. **Observation** - quote, downtime, net NAV.
7. **Ledger/NAV** - single posting.
8. **Invariants** - condition bounded.

## Source-verified specifics and gaps

- Milking is refused while the parlor is out of service, and the readiness window is persisted.
- No double-post path was found.
