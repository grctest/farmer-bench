# Stage 5 — Settlement ticket

**Question:** trace `buildSettlementTicket` and `settledLotPriceCents`; is the
haircut applied to cash or receivables?

## What the source shows

- `src/farmbench/engine/elevator.ts#buildSettlementTicket` prints one line per
  deduction (`moisture_shrink`, `drying_charge`, `grade_discount`,
  `cracked_grain_dockage`, `bin_mixing_dockage`, `mycotoxin_dockage`,
  `inspection_defect`, `queue_idle`, `handling_fee`, `freight`) and returns
  `grossCents`, `deductionsCents` and `netCents = max(0, gross + deductions)`.
  Every cent sits on a named line.
- `src/farmbench/tools/registry/logistics.ts` `settle_elevator` builds the ticket
  input with the state-derived market price and
  `gradeDiscountCents: gradeDiscountFromPriceCents(...)` (line ~1879-1985),
  then posts the ticket net: cash debit, crop_sales credit, and inventory removal
  for the lot.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` applies the
  same table inside the per-unit price for the spot/contract paths.

## Verdict

**Works.** The haircut reduces the amount actually paid (cash), not a memo. The
rounding divergence in stage 3 is the only inconsistency.

## Evidence

Source-verified: `engine/elevator.ts#buildSettlementTicket`,
`tools/registry/logistics.ts` (`settle_elevator`),
`engine/market-sale-paths.ts#settledLotPriceCents`.
