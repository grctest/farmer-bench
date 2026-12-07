# Stage 07 — Repair and parts

**Stage question:** Are downtime, parts delay, express and yard paths live and non-destructive on rejection, and can a cultivator under repair not till?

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
| Downtime 2/4 days, express -1, yard -1 | `engine/machinery.ts:994-1023` | source-verified | true |
| Express 1.5x | `engine/machinery.ts:977`, `:1025` | source-verified | true |
| Yard skill >= 0.5, 4 crew-hours | `tools/registry/machinery-repair.ts:47` | source-verified | true |
| Rejected repair debits nothing | `machinery-repair.ts` early returns | source-verified | true |
| Under-repair cannot activate | `registry-work-order-activation.ts:200-205` | source-verified | true |
| Idempotent repair | `engine/machinery.ts:2410-2485` | source-verified | true |

## Trace

`repair_machine` -> validate -> quote/downtime -> `applyEffects` -> out-of-service + readyTick -> Night `completeReadyRepairs` -> persisted -> NAV.

## Specifics and gaps

- A second claim while pending returns `REPAIR_ALREADY_PENDING` without re-posting.
