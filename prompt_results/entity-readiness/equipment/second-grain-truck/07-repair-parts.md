# Stage 7 — Repair and parts

## Status

**Fully functional (source-verified).** The repair path quotes, charges and
stamps the correct truck; express, yard and parts-delay branches are live;
the same job cannot double-post; repair completion resumes the paused list.

## Evidence matrix

| Requirement | Public tool / action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol (evidence class) |
|---|---|---|---|---|---|---|---|---|---|
| `repair_machine` on the second ID quotes through `repairQuoteCents`/`repairNetNavCents` | `repair_machine` — closed TypeBox schema: `machineId` (req), `conditionGain` 1..100 default 20, `vendor: 'dealer'|'yard'`, `workerId` (opt), `express` (opt) | `machinery` domain; phase `M/A/E`; id must exist; rejected if already pending (`REPAIR_ALREADY_PENDING`) or full condition | `repairToolEntries#repair_machine` | `machineRepairQuote` computes `conditionGainApplied`, `days`, `dealerRepairQuoteCents` (NAV-consistent), `labourCents`, `partsCents`, `totalCents`, `resaleBefore/After`, `valueGainCents`, `netNavCents` | `completeReadyRepairs` runs every tick when `readyTick <= clock.ticks` | `outOfService: true`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds`; condition and resale recomputed via `withRecomputedResale` | status exposes `repairTimeDays`/`repairVendor`; `get_work_order_resume` lists paused orders | `postOnceKeyedLedgerEntry` `repairs` debit / `cash` credit; once-key = `repairLedgerOnceKey(machineId, workshopJobId:condition:gain)` | `tools/registry/machinery-repair.ts#repair_machine`, `engine/machinery.ts#machineRepairQuote`, `#repairValueGainCents`, `#repairNetNavCents` (source-verified) |
| Downtime 2 or 4 days + parts delay 0/5/2, −1 express, −1 yard, floor 1 | same | `repairDowntimeDays`: base 2 if conditionGain ≤20 else 4; `repairPartsDelayDays` 0 in stock, 5 at peak (days 110–150 or 270–310), else 2; −1 express; −1 yard; `max(1, …)` | handler | stores `readyTick = readyTickAfterDays(clock.ticks, days)` | Night clears when ready | persisted | status `readyTick`/`repairTimeDays` | none until repair run | `engine/machinery.ts#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason` (source-verified) |
| Express costs 1.5× | `repair_machine` with `express: true` | `REPAIR_EXPRESS_MULTIPLIER = 1.5` in `repairQuoteCents`; −1 day | handler | stores `expressRequested: true`, `partsStatus: 'express'` (if no parts) | — | persisted | — | higher `repairs` debit | `engine/machinery.ts#REPAIR_EXPRESS_MULTIPLIER`, `#repairQuoteCents` (source-verified) |
| Yard repair = half cash + spare-parts lot + worker skill ≥0.5 + 4 crew-hours | `repair_machine` with `vendor: 'yard'` | `PARTS_UNAVAILABLE` without `spare-parts` lot; `INSUFFICIENT_SKILL` if worker skill <0.5; `OPERATOR_EXHAUSTED`; owner-only skips skill | handler | `labourCents = round(quote/2)`, `partsCents = unit value consumed`, `totalCents = parts + labour`; `updateWorkerDay(hours=4, overtime)`; owner-only adds 4 h to wellbeing | — | part lot quantity/value decremented; pay accrued; invariants | status `repairVendor: 'yard'`, `partsStatus: 'in_stock'` | `repairs` debit equals `parts + labour`; `inventory` credit for parts; wages settle Night | `tools/registry/machinery-repair.ts#repair_machine` (`REPAIR_YARD_LABOUR_HOURS = 4`) (source-verified) |
| NAV debits the true cost once against the correct truck | handler | duplicate check `hasLedgerOnceKey` → `ALREADY_SETTLED`; `repairMachine` updates the specific machine | handler | `withRecomputedResale` and `repairValueGainCents` feed `repairNetNavCents` | — | once key; machine-specific | — | posts exactly once | `tools/registry/machinery-repair.ts#repair_machine`, `engine/machinery.ts#repairNetNavCents` (source-verified) |
| Repair completion | — | `completeReadyRepairs` checks `readyTick <= clock.ticks` | — | clears `outOfService`; resumes `repairResumeWorkOrderIds` if operator/field valid | `createMachinerySystem` every tick | status restored; resume list cleared | — | none | `engine/machinery-system.ts#completeReadyRepairs` (source-verified) |

## Notes

- Dealer repair does not require spare parts on hand; only yard repair consumes
  a `spare-parts` lot. A dealer job's `partsInStock` flag only changes the
  downtime delay: 0 if any spare-parts lot exists, otherwise 2/5 days.
- `repairQuoteCents` (full-condition basis) is retained for the published audit
  quote; the live charge is the NAV-consistent `dealerRepairQuoteCents` inside
  `machineRepairQuote`.
- No finding specific to this stage; the repair/parts loop is coherent.

## Assessment

**Fully functional** at source level: quote, express premium, yard discount and
skill gate, spare-part consumption, once-only ledger posting, downtime and
resume are all live and per-truck.
