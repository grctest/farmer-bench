# Stage 6 - Repair and delay

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/machinery.ts#machineRepairQuote` composes
  `repairQuoteCents`, `repairPartsDelayDays` and `repairDowntimeDays` into one
  record (`machineId`, `partsCents`, `labourCents`, `days`, `vendor`,
  `resumeWorkOrderIds`) - see `lat.md/machinery-labor.md#Machinery wear`.
- `repairQuoteCents` is consumed by the shop (`src/farmbench/engine/shop.ts`,
  shop.ts:17) and by direct repair paths (machinery.ts:1045, 2609).
- `repairPartsDelayDays` is used by the quote (machinery.ts:1013), so parts
  availability changes downtime.
- `openRepairJob` refuses a job when the part is merely ordered, not on hand,
  and `completeRepairJob` applies the real `repairMachine` condition gain after
  downtime (`lat.md/machinery-labor.md#Shop, parts and preventive maintenance`).
- A grounded machine keeps its slot unavailable until `outOfService` clears and `readyTick` passes; the resume plan honours that.

## What is broken or missing

- Four distinct lead-time authorities coexist (`partsLeadDays` 2/14/7,
  `repairPartsDelayDays` 0/5/2, `SHOP_PARTS` 1-5, `FALLBACK_LEAD_TIME_DAYS`
  0/14/28) and are explicitly not merged (`lat.md/machinery-labor.md#Shop, parts and preventive maintenance`), so the downtime the agent is quoted can differ from the parts delay it experiences.
- The `readyTick` stamped at breakdown (2/5 days) is independent of the quote's `days`, so the machine may be "ready" while the quote says more downtime.

## Fix

- Make `readyTick` derive from the same `machineRepairQuote` the agent is shown, or publish both clocks explicitly on the machine row with which one gates resume.
