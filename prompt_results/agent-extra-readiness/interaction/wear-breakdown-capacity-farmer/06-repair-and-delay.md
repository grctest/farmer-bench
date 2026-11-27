# Stage 6 — Repair and delay

Persona step: verify repair quotes charge the ledger and parts downtime withholds the slot.

## Source-verified

- `repairQuoteCents(fullConditionValueCents, conditionGain, express)` (`machinery.ts#repairQuoteCents:855-867`) computes a full-basis published quote; `dealerRepairQuoteCents` (875–885) charges against current resale basis, the NAV-consistent cash quote.
- `repairPartsDelayDays(partsInStock, peakSeason)` (`machinery.ts:810`) is consumed by `repairDowntimeDays` (824–852) and `shop.ts#openRepairJob:271`.
- `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` computes `downtimeDays` (245–252), `quotedCents` (265–273), `costCents`, checks cash, then writes `outOfService:true`, `readyTick: readyTickAfterDays(ticks, downtimeDays)`, `repairTimeDays`, `partsStatus` (303–317) and posts the ledger (360–…). `manage_shop` (`shop.ts#completeRepairJob`) calls `repairMachine` and clears `outOfService` after downtime.
- `lat.md/machinery-labor.md#Shop, parts and preventive maintenance` documents parts lead times and bay throughput.

## What works / what is broken

- **Works**: quote, cash charge, parts delay and slot withholding are all real; `partsStatus`/`readyTick` are agent-visible via `get_machinery_status`.
- **Broken / missing**: the repair charge is only posted when the agent calls `repair_machine`/shop completion — a breakdown itself posts no repair cost (only wear cost from `postWorkOrderCosts`). This is consistent with "notices + agent action" but means a neglected broken machine has no ongoing finance consequence until repaired.
- **Fix**: if the finance lens requires breakdown to charge immediately, post a bounded diagnostic/visit debit in the `rollBreakdown` branch of `machinery-system.ts:394-407`; otherwise document that breakdown cost is deferred to repair. No other source change needed.
