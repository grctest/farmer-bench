# Stage 3 — Dockage at sale

**Question:** confirm the bruise dockage reduces the price actually paid for root
crops.

## What the source shows

- The dockage is applied as a quantity reduction at harvest
  (`harvestedQuantity * (1 - stoneDockage)` in `crop-completion-harvest.ts`), so
  the sale revenue (`price × quantity`) falls proportionally at every outlet.
- Root lots also carry a bruise share (`bruisePct`) priced by
  `settledLotPriceCents`/`cropQualityRefusal`; stone-pick passes reduce
  `field.stoneLoad` through `crop-operations.ts#applyFieldOperationCompletion`'s
  stone-pick branch (load reduced by one per pass, min 0).
- The harvest summary records the reduced quantity.

## Verdict

**Works, by quantity not by price line.** The stone effect is real money but is invisible as a named "stone dockage" line on the settlement ticket; the agent sees fewer bushels rather than a dock. That is a transparency gap (F2, Low).

## Fix

Stamp `stoneDockagePct` on the harvest report/lot so the ticket and field status can explain the missing bushels.

## Evidence

Source-verified: `engine/crop-completion-harvest.ts#applyHarvestCompletion`,
`engine/crop-operations.ts` (stone-pick branch),
`engine/market-sale-paths.ts#settledLotPriceCents`.
