# Stage 7: Repair and parts

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_machine` (order 46), `repair_machine_dealer`/`46.5` entries, `manage_shop`, `get_machine_status` |
| Reachable | PASS | repair refused with cash/skill/parts codes; a broken machine cannot be bound until `readyTick` |
| Executed | PASS | `machineRepairQuote`, `repairMachine`, `completeReadyRepairs` (Night), resume-on-repair |
| Effective | PASS | condition and resale restored; paused work orders resume from the persisted id list |
| Observable and recoverable | PASS | quote record (parts/labour/days/vendor/resume ids), refusal codes with enabling tools |
| Settled and durable | PASS | once-keyed repairs account debit; no double posting on retry |
| Repeatable and economical | NOT RE-PROBED | no fixed-seed run |

## Trace

- **Public tool / schema:** `repair_machine` accepts `machineId`, `vendor: dealer|yard`, `express`, `partsInStock`, `conditionGain`, optional `workerId` (`tools/registry/machinery-repair.ts`, lines 55+); yard requires an employed worker.
- **Registration / availability:** repair entries at 46/46.5; layout uses `REPAIR_YARD_LABOUR_HOURS = 4` (line 40), skill floor 0.5 (lines 179, 225), `INSUFFICIENT_SKILL` and stocked-parts refusal (line 259).
- **Handler / engine:** `repairDowntimeDays` (machinery.ts, 1011–1039) = base 2 (gain ≤20) or 4 + `repairPartsDelayDays` (0 in stock / 5 peak / 2 otherwise, lines 997–1003) − 1 express − 1 yard, floored at 1. `repairQuoteCents` (1042–1054) applies `REPAIR_EXPRESS_MULTIPLIER = 1.5`; `machineRepairQuote` (1129–1172) sets yard labour to half cash plus stocked parts, records `days`, `vendor`, `resumeWorkOrderIds`, and an exact `partsCents + labourCents` total. Rejected repairs return before any cash/condition write.
- **Scheduler/Night:** `completeReadyRepairs` runs in the machinery tick (machinery-system.ts, line 269); `machinery.ts#pausedWorkOrderIdsForMachine` and the completion pass resume exactly the persisted ids (B489).
- **Persistence/invariants:** `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId`; `postOnceKeyedLedgerEntry`/`repairLedgerOnceKey` guard double posting.
- **Observation:** quote comparison and machine dossier in the operator desk; `get_machine_status` publishes condition and quote.
- **Settlement:** `repairs` debit and `cash`/`inventory` credits post once; NAV is recomputed from the stable full-condition basis, so repair cannot compound NAV.

## Entity-specific checks

- Downtime of 2 or 4 days plus parts delay, express 1.5×, yard half-cash with skill ≥0.5 and 4 crew-hours all match the prompt.
- A sprayer under repair (`outOfService` / `readyTick`) cannot be bound; a rejected repair debits nothing; the quote and condition change post once.

## Findings

- No stage-specific open finding.

Back to the [pack index](README.md).
