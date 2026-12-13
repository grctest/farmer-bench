# Stage 5 - Repair cost: is the repair really charged and settled?

## What works (source-verified)

- The Night burst bill is posted by `settleAgronomyCharges` as a repairs debit / cash credit,
  keyed `settlement:burst-irrigation-repair:<fieldId>:<yearIndex>` so it cannot double-post
  (`src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges`,
  `#burstIrrigationRepairOnceKey`).
- `repair_burst_pipe` (operations, M/A/E) checks the stamp, refuses when nothing is stamped
  (`NO_IRRIGATION_NEEDED`), charges the same engine-derived 65,000c only when the Night has not
  already posted it (`burstCostPosted`), and clears the stamp and marker via
  `clearBurstFromField` (`src/farmbench/tools/registry/infrastructure.ts`,
  `src/farmbench/engine/water-rights.ts#clearBurstFromField`).
- Insufficient cash is refused with `borrow_operating_line` as the enabling tool.

## What is broken or missing

- The repair amount is a constant, recomputed from `burstPipeOutcome(winterised:false,
  overdue:true, coldSnap:true)` rather than from the field's system - so it is always exactly the
  flat bill even when the actual burst was a smaller system.
- The Night posting is not cash-gated: `postOnceKeyedLedgerEntry` posts even if cash is short, so
  the farm can go cash-negative and `repair_burst_pipe`'s `INSUFFICIENT_FUNDS` branch is
  unreachable in the normal path (the marker is already set).
- The ledger debit goes to `repairs` (an expense) while tile repair goes to `structures` - two
  repair classes with different accounting for comparable work.

## How to fix

1. Quote the repair from the field's system (acres, pivot/well/drip) and pass it through the
   Night record and the tool.
2. Either cash-gate the Night posting (record an uncovered obligation) or document that the bill
   is allowed to overdraw.
3. Standardize the repair accounting class across irrigation and drainage repairs.
