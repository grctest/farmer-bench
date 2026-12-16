# Stage 5 — Repair cost

Question: is the repair really charged and settled?

## What works

- **source-verified** a burst record carries `repairCostCents` (65,000) and `burstUntilDay`;
  `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` debits `repairs` and
  credits `cash` for the total, and `burstIrrigationRepairOnceKey` prevents a second charge.
- **source-verified** `repair_burst_pipe` clears the stamp through `clearBurstFromField` and
  posts the outcome-derived cost; the marker is removed so a second repair call cannot charge
  twice.
- **source-verified** the 65,000c is an order of magnitude above the 6,000c close-out, so the
  asymmetry is intentional and priced.

## Gaps

- If the field record has no `repairCostCents` the settlement synthesises a failed outcome
  with `coldSnap: true`, `overdue: true` and `winterised: false` at the completed clock (a
  documented fallback), so an omitted cost still prices a genuine failure; but that also means
  the agent cannot distinguish "recorded" from "synthesised" in the ledger memo.
- The burst cost is a flat constant with no dependency on field size or system value.

## Fix

- Stamp the burst record's origin (`recorded` vs `synthesised`) and scale the repair by system acres within a published band.
