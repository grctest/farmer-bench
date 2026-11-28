# Stage 6 — Repair and delay

**Status: WORKS.** Repair charges the ledger and withholds the slot for modeled downtime.
*Evidence: source-verified.*

`src/farmbench/engine/machinery.ts#repairPartsDelayDays` (810), `#repairDowntimeDays`
(824), `#repairQuoteCents` (855) and `repairMachine` (880) are live: callers in
`engine/shop.ts:262-271` and `tools/registry/machinery-repair.ts:256-267` compute the
published quote, apply the wait and debit the ledger; the slot stays absent while
`outOfService`/`readyTick` hold. `lat.md/machinery-labor.md#Machinery wear` names these
symbols. (committed-artifact + source-verified.)

No defect: repair is not a notice-only promise.
