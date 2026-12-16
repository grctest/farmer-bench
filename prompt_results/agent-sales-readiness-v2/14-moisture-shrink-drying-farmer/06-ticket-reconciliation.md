# Stage 6 — Ticket reconciliation

**Question:** does `buildSettlementTicket` deduct shrink weight and drying cents
from the amount actually paid?

## What the source shows

`src/farmbench/engine/elevator.ts#buildSettlementTicket`:

- `shrinkCents = round(shrinkQuantityBu * price)` → `moisture_shrink` line
  (negative),
- `drying_charge`, `grade_discount`, `cracked_grain_dockage`,
  `bin_mixing_dockage`, `mycotoxin_dockage`, `inspection_defect`, `queue_idle`,
  `handling_fee` and `freight` each print as negative lines,
- `gross = quoteGross + certificationPremium + reputationDelta`,
- `net = max(0, gross + deductions)`.

The `settle_elevator` handler posts that `netCents`. A web-client ticket
reconciliation (`ticket-reconcile.ts#reconcileTicket`) compares the itemized net
with the posted amount and shows a mismatch; within one cent counts as a match.

## Verdict

**Works.** The ticket is the payment formula, not a readout, and the lines sum
exactly to net. No gap.

## Evidence

Source-verified: `engine/elevator.ts#buildSettlementTicket`,
`tools/registry/logistics.ts` (`settle_elevator`).
