# 8. Repair and parts

## Scope anchor

`repairQuoteCents` prices parts at 0/5/2 (stocked/peak/baseline),
`repairDowntimeDays` at 2 or 4 days, express at 1.5×, yard repair at half cash
with skill ≥ 0.5 and 4 crew-hours. `repairToolEntries` exposes full, express and
yard paths with an exact schema; a rejected quote consumes nothing; restored
condition and hours match the quote.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Parts lead days | `engine/machinery.ts#repairPartsDelayDays` (1045) | In stock 0; not stocked → 5 in peak (`isPeakRepairSeason` days 110-150/270-310) else 2. | source-verified |
| Downtime | `machinery.ts#repairDowntimeDays` (1059) | Base 2 if gain ≤ 20 else 4; + parts delay; express −1; yard −1; min 1. | source-verified |
| Quote | `machinery.ts#repairQuoteCents` (1090), `#dealerRepairQuoteCents` (1110), `#machineRepairQuote` (1191) | `base = round(resale × gain / 100)` (min 1); express ×1.5; dealer quote prices against current realistic resale; yard labour = half the dealer quote plus stocked `partsCents`; `totalCents` is the `repairs` debit. | source-verified |
| Tool schema | `tools/registry/machinery-repair.ts#repairToolEntries` (line 53) → `repair_machine` | Closed TypeBox schema: required `machineId`; optional `conditionGain` (1-100, default 20), `vendor: dealer|yard`, `workerId`, `express`. | source-verified |
| Yard gate | `repair_machine` (lines 150-250) | Yard needs an employed worker with `skill ≥ 0.5`, not injured/ill/fatigued; a stocked `spare-parts` lot (`PARTS_UNAVAILABLE`); consumes 1 part; accrues `REPAIR_YARD_LABOUR_HOURS = 4` through `updateWorkerDay`, half cash. | source-verified |
| Rejection consumes nothing | `repair_machine` (lines 100-330) | All validation (`UNKNOWN_MACHINE`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `VALIDATION_ERROR`, `NO_OPERATOR`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `ALREADY_SETTLED`) returns `state` unchanged; inventory is only written into the returned state after the ledger posts. | source-verified |
| Settlement | `machineRepairQuote` + `postOnceKeyedLedgerEntry` | Posts `repairs` debit (parts + labour), `cash` credit (labour) and `inventory` credit (parts) keyed by `repairLedgerOnceKey`; sets `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`; `assertStateInvariants(nextState)` before return. | source-verified |
| Return to work | `completeReadyRepairs` in `createMachinerySystem`; `repairMachine` restored condition; `resumeWorkOrderIds` | At `readyTick`, out-of-service clears and paused operator-held orders resume exactly the persisted ids. A completed quote has restored `condition`; `engineHours` continues by design. | source-verified |
| Restoration matches quote | `repairMachine` (line 453) | Applies `conditionGainApplied` and recomputes resale; the tool response reports `condition`, `repairQuote`, `downtimeDays`, `costCents`. | source-verified |

## End-to-end trace

`repair_machine {machineId, conditionGain, vendor, express, workerId}` →
validation → `machineRepairQuote` → `postOnceKeyedLedgerEntry` → condition/resale
write → `outOfService` + `readyTick` → Night `completeReadyRepairs` clears the
out-of-service flag → `repairResumeWorkOrderIds` resume the paused weed order.

## Verdict

**Fully functional (source-verified)** for repair pricing, downtime and the
full/express/yard paths.

