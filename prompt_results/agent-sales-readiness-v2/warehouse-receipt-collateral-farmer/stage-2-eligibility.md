# Stage 2 - Eligibility

Question: does `eligibleCollateralFromState` count only stored grain with a real warehouse
receipt and a live lot, with a caller-declared value ignored?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Receipt marker | `record_warehouse_receipt` | `warehouse_receipt:<lotId>` | `src/farmbench/tools/registry/finance-credit.ts:1292`; `src/farmbench/engine/lender.ts:153` |
| Receipt writer | `recordWarehouseReceipt` | requires the lot to exist; idempotent | `src/farmbench/engine/lender.ts:169` |
| Eligibility | `eligibleCollateralFromState` | filters lots by `hasWarehouseReceipt`, prices via `collateralOutletLotDecision` | `src/farmbench/engine/lender.ts:233` |
| Refused lot | `collateralOutletLotDecision` | held/quarantined/unsound -> zero | `src/farmbench/engine/lender.ts:199` |
| Caller value | pledge handler | `ignoredArgs` echoed; value resolved from state | `src/farmbench/tools/registry/finance-credit.ts:795` |

## What works

- Only lots carrying a persisted receipt marker are counted, and a refused lot contributes zero
  through the shared food-safety gate. A caller-declared collateral value is ignored in favour of
  `resolveCollateralValueCents`.
- The receipt is idempotent, so re-filing cannot duplicate the marker.

## What is broken or missing

- `recordWarehouseReceipt` checks only that the lot id exists (`lender.ts:176-179`). It does not
  require the lot to be stored grain in a storage structure, so a receipt can be attached to any
  inventory lot (e.g. a fresh produce or livestock-product lot) and enter the borrowing base.
- There is no receipt expiry, issuer identity or audit; the marker is permanent even if the lot's
  condition changes (though value re-derives each read).

## Fixes

- Require the lot to be a grain/oilseed product in a real storage structure (and optionally a
  `binPrep`/quality check) before recording a receipt.
- Stamp issuer/date and re-validate on each borrowing-base read.
