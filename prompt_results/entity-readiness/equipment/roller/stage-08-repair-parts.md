# Stage 08 — Repair and parts

**Stage question:** Does `repairQuoteCents` price parts at 0/5/2, downtime at 2/4 days, express at 1.5x and yard at half cash with skill >= 0.5 and 4 crew-hours, with no debit on a rejected quote and a real condition recovery?

**Evidence base:** source-verified. No runtime probe.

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

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Parts delay 0/5/2 | `engine/machinery.ts:980-987` | source-verified | true |
| Downtime 2/4, express -1, yard -1 | `engine/machinery.ts:994-1023` | source-verified | true |
| Express 1.5x | `engine/machinery.ts:977`, `:1025` | source-verified | true |
| Yard skill >= 0.5, 4 crew-hours | `tools/registry/machinery-repair.ts:47` | source-verified | true |
| Rejected quote debits nothing | `machinery-repair.ts` early returns | source-verified | true |
| Condition recovers to quoted state | `engine/machinery-system.ts` `completeReadyRepairs` | source-verified | true |

## Trace

`repair_machine` -> validate -> quote/downtime -> `applyEffects` -> out-of-service + readyTick -> Night completion -> condition/resale recomputed -> persisted -> NAV.

## Specifics and gaps

- A second claim while pending returns `REPAIR_ALREADY_PENDING` without re-posting.
