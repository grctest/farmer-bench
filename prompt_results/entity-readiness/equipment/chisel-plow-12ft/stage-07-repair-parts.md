# Stage 07 — Repair and parts

**Stage question:** Are downtime, parts delay, express and yard paths live and non-destructive on rejection, and can a plow under repair not till?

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
| Parts delay 0 in stock, 5 peak, 2 otherwise | `engine/machinery.ts:980-987` (`repairPartsDelayDays`) | source-verified | true |
| Downtime 2 or 4 days, express -1, yard -1 | `engine/machinery.ts:994-1023` (`repairDowntimeDays`) | source-verified | true |
| Express 1.5x | `engine/machinery.ts:977`, `:1025` (`repairQuoteCents`) | source-verified | true |
| Yard needs skill >= 0.5 and 4 crew-hours | `tools/registry/machinery-repair.ts:47` (`repair_machine`) | source-verified | true |
| Rejected repair debits nothing | `machinery-repair.ts` early returns before `applyEffects` | source-verified | true |
| Under-repair machine cannot activate | `tools/registry-work-order-activation.ts:200-205` (`MACHINE_OUT_OF_SERVICE`) | source-verified | true |
| Repair posts once, idempotent | `engine/machinery.ts:2410-2485` (`repairCompletionKey`, `applyIdempotentRepair`) | source-verified | true |

## Trace

`repair_machine` -> validates machine, condition gain, vendor, operator skill/fatigue, parts -> `repairQuoteCents`/`repairDowntimeDays` -> `applyEffects` posts cash -> machine `outOfService=true`, `readyTick` -> Night `completeReadyRepairs` restores condition and recomputes resale -> persisted -> NAV via `scoreFarmRun`.

## Specifics and gaps

- A second claim while `outOfService` and `readyTick > clock.ticks` returns `REPAIR_ALREADY_PENDING` without re-posting.
