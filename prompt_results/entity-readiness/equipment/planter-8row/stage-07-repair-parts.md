# Stage 07 - Repair and parts

**Stage question:** Do `repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` give 2/4 days plus parts 0/5/2, express 1.5x, yard half cash with skill >= 0.5 and 4 crew hours; does a rejected repair debit nothing; can a planter under repair plant; does the quote/condition post once?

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
| Parts delay 0/5/2 | `src/farmbench/engine/machinery.ts#repairPartsDelayDays` (lines 980-986) | source-verified | Confirmed |
| Downtime and express/yard | `#repairDowntimeDays` (lines 994-1022) | source-verified | Confirmed |
| Express 1.5x | `#repairQuoteCents` (lines 1025-1037) | source-verified | Confirmed |
| Yard half cash, skill, crew hours | `src/farmbench/tools/registry/machinery-repair.ts` lines 136-202, 279-302 | source-verified | Confirmed |
| Rejected repair debits nothing | `machinery-repair.ts` early returns | source-verified | Confirmed |
| Under-repair planter is out of service | `machinery-repair.ts` line 305; `scheduler.ts` line 738 | source-verified | Confirmed |

## Trace

`repair_machine` -> guards -> vendor branch -> quote/downtime -> `outOfService: true` -> `applyEffects` post -> `completeReadyRepairs` at Night.

## Source-verified specifics and gaps

- All gates present and wired (source-verified). A planter under repair is refused by the scheduler's out-of-service check.
