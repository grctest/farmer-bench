# Stage 2 — Eligibility

## Question

Does `eligibleCollateralFromState` count only stored grain with a real warehouse
receipt and a live lot, with a caller-declared value ignored?

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1).
- Outcome: **Mostly works, with eligibility leaks.**

## What works

- `eligibleCollateralFromState` (`src/farmbench/engine/lender.ts:258`) only
  counts a lot when `hasWarehouseReceipt(applications, lot.id)` is true and the
  lot is not pledged. A receipt is a real state marker written by
  `recordWarehouseReceipt` (`lender.ts:177`) behind `warehouseReceiptKey`
  (`warehouse_receipt:<lotId>`), not a caller value.
- Caller-declared values are ignored and echoed: passing
  `valueCents: 999_999_999` to `record_warehouse_receipt` returned
  `valueCents: 460000` and `ignoredArgs: ['valueCents']`
  (`probe-collateral-loop.seed1.out`).
- The per-lot value comes from `collateralOutletLotDecision` (`lender.ts:222`),
  which returns 0 for refused/contaminated lots and uses
  `lot.valueCents` (not a caller field) for allowed lots.
- Before a receipt, `grainWithReceiptsCents` and `borrowingBaseCents` were 0;
  after filing the receipt they became 460,000c / 276,000c.

## What is broken or missing

- **Non-grain lots are eligible.** `recordWarehouseReceipt` only checks that
  the lot id exists in `state.inventory` (`lender.ts:184`) and
  `eligibleCollateralFromState` does not filter on `productId` or
  `handlingClass`. In `probe-eligibility-edges.seed1.out`, filing a receipt on
  an `eggs` lot (240 egg) produced `receiptCode: OK` and
  `grainWithReceiptsCents: 100000` / `borrowingBaseCents: 60000`. The field is
  named `grainWithReceiptsCents` and the lens says stored grain.
- **Dead lots count.** There is no `lot.quantity > 0` liveness check in the
  receipt filter. In the same probe, a corn lot with `quantity: 0` and a stale
  `valueCents: 460000` produced `grainWithReceiptsCents: 460000` and
  `borrowingBaseCents: 276000` — phantom collateral against an empty lot.
- **No storage-location check.** A receipt can be filed on a lot with no
  `storageStructureId`, so "stored grain" is not enforced by bin/elevator
  presence.

## Fix

- In `recordWarehouseReceipt` (`lender.ts:177`): reject when
  `lot.quantity <= 0`, when the lot is not a grain/oilseed handling class
  (`grainHandlingProfiles()` or `crop catalog handlingClass === 'grain' | 'oilseed'`),
  or when `lot.storageStructureId` is absent; return an `INELIGIBLE_COLLATERAL`
  / `UNKNOWN_LOT` code rather than recording the marker.
- In `eligibleCollateralFromState` (`lender.ts:258`): tighten the filter to
  `lot.quantity > 0 && hasWarehouseReceipt(...) && isStoredGrainLot(lot)` so a
  previously filed receipt on a depleted lot cannot keep collateral alive.

