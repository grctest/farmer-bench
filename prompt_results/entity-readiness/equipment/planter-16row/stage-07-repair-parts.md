# Stage 07 - Repair and parts

**Stage question:** Do the repair helpers/tools deliver the published quote, downtime, express and yard split; does a rejected repair debit nothing; can a planter under repair plant; does it post once?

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
| Parts delay 0/5/2 | `src/farmbench/engine/machinery.ts#repairPartsDelayDays` (980-986) | source-verified | Confirmed |
| Downtime / express / yard | `#repairDowntimeDays` (994-1022) | source-verified | Confirmed |
| Express 1.5x | `#repairQuoteCents` (1025-1037) | source-verified | Confirmed |
| Yard half cash + skill + crew | `src/farmbench/tools/registry/machinery-repair.ts` (136-202, 279-302) | source-verified | Confirmed |
| Non-destructive rejection | early returns | source-verified | Confirmed |
| Under repair cannot plant | `machinery-repair.ts` line 305; `scheduler.ts` line 738 | source-verified | Confirmed |

## Trace

`repair_machine` -> guards -> vendor branch -> `outOfService` -> post -> `completeReadyRepairs`.

## Source-verified specifics and gaps

- Full seam present; no finding.
