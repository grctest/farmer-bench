# Stage 7 — Repair and parts

**Stage verdict: Fully functional**

## Trace

| Aspect | Current source | Evidence class |
|---|---|---|
| Public tool / action | `repair_machine` (machinery-repair.ts, order 46, M/A/E) with `machineId`, `conditionGain`, `vendor: dealer|yard`, `workerId`, `express`; `manage_shop` (`orderParts`, `openRepairJob`, `completeRepairJob`). | source-verified |
| Registration / availability | `repairToolEntries` registered once; closed TypeBox `inputSchema` for `repair_machine`; yard vendor requires an employed worker. | source-verified |
| Handler | `machinery-repair.ts#repairToolEntries` `repair_machine` invoke (skill/fatigue/cash gates at ~110–235, quote at ~309, post at ~357–394). | source-verified |
| Engine mutation | `machinery.ts#machineRepairQuote`, `#repairDowntimeDays`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#repairMachine`, `#readyTickAfterDays`, `#pausedWorkOrderIdsForMachine`; `shop.ts#completeRepairJob` applies the same `repairMachine` gain. | source-verified |
| Scheduler / Night caller | `machinery-system.ts#completeReadyRepairs` clears `outOfService` at `readyTick`; `#createMachinerySystem` resumes exactly `repairResumeWorkOrderIds` on completion, else scheduler machine-breakdown recovery. | source-verified |
| Persisted state / invariants | `machine.condition`, `resaleValueCents`, `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`; ledger once-key `repairLedgerOnceKey`. | source-verified |
| Observation / alert | `get_machinery_status` publishes `partsStatus`, `repairTimeDays`, `repairResumeWorkOrderIds`, `fullConditionValueCents`, `saleQuoteCents`; grounded/breakdown notices name `repair_machine`. | source-verified |
| Ledger / NAV | Quote posts `partsCents + labourCents` once to `repairs` (yard labour half cash + stocked part, skill ≥0.5 and 4 crew-hours; express 1.5×); NAV rises from `withRecomputedResale` on the stable basis. | source-verified |

## Gate assessment

- **Exposed / Reachable** ✅ — repair quote and downtime published; vendor, worker and express are bounded args; no caller-supplied price.
- **Executed** ✅ — `repairDowntimeDays` = 2 (gain ≤20) or 4, plus `repairPartsDelayDays` (0 in stock / 5 peak / 2 otherwise), −1 express, −1 yard, floor 1; express 1.5×; yard half cash with skill ≥0.5 and 4 h.
- **Effective** ✅ — condition restored once, `outOfService` until `readyTick`, paused operator-held orders persisted and resumed; a rejected repair (`MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `INSUFFICIENT_SKILL`, cash check) returns unchanged state — debits nothing.
- **Observable / recoverable** ✅ — specific codes; `REPAIR_ALREADY_PENDING` reports `readyTick`; `get_machinery_status` lists resume ids.
- **Settled / durable / repeatable** ✅ — once-keyed ledger posting; condition/resale published truth; a second claim inside downtime cannot re-post or extend downtime.

## Evidence matrix

| Mechanic | Value | Source |
|---|---|---|
| Downtime | 2/4 + parts delay − express − yard, floor 1 | `machinery.ts#repairDowntimeDays:1011–1039` |
| Parts delay | 0 stocked / 5 peak / 2 otherwise | `machinery.ts#repairPartsDelayDays:997–1003` |
| Express | 1.5× | `machinery.ts#REPAIR_EXPRESS_MULTIPLIER = 1.5` |
| Yard terms | half labour + part, skill ≥0.5, 4 h | `repairToolEntries:179–235,357`; `REPAIR_YARD_LABOUR_HOURS = 4` |
| Quote basis | resale-condition basis, floor at gain | `machinery.ts#machineRepairQuote:1129–1172`, `#dealerRepairQuoteCents` |
| Rejected repair | no mutation | `machinery-repair.ts:118–136` |

Back to the [pack index](README.md).
