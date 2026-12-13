# Stage 2 - Eligibility

Question: does `eligibleCollateralFromState` count only stored grain with a real warehouse
receipt and a live lot, with a caller-declared value ignored?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Receipt marker | `record_warehouse_receipt` | `warehouseReceiptKey(lotId)` = `warehouse_receipt:<lotId>` | `src/farmbench/engine/lender.ts:152-166`; `src/farmbench/tools/registry/finance-credit.ts:1359-1401` | source-verified |
| Receipt precondition | tool | lot must exist in `state.inventory`; no storage/grain check | `src/farmbench/engine/lender.ts:169-189` | source-verified |
| Grain value | `eligibleCollateralFromState` | receipted lots -> `collateralOutletLotDecision(...).valueCents` | `src/farmbench/engine/lender.ts:237-243`, `:199-229` | source-verified |
| Live lot | eligibility | iterates `state.inventory` only | `src/farmbench/engine/lender.ts:237-238` | source-verified |
| Caller value | `pledge_collateral` | `collateralValueCents` echoed as ignored | `src/farmbench/tools/registry/finance-credit.ts:797-804`, `:885` | source-verified |
| Quality/held lot | eligibility | `lotGradeHoldQuarantineBlock` zeroes value | `src/farmbench/engine/lender.ts:218-227` | source-verified |
| Stored requirement | none | `storageStructureId` never read in eligibility | `src/farmbench/engine/lender.ts:233-306` | source-verified |
| Product requirement | none | any lot product (eggs, milk, seed) can be receipted | `src/farmbench/engine/lender.ts:176-179` | source-verified |

## What works

- A receipt must name a lot that exists in inventory, and eligibility iterates live
  inventory, so a receipt for a sold or removed lot contributes nothing.
- Value is the lot's own state-derived value after the shared outlet decision (grade,
  hold, quarantine, fuel-contamination), never a caller number; `collateralValueCents`
  is echoed as ignored.
- Eligibility is recomputed every read (`deriveCollateralFunds` re-resolves value), so a
  stale marker cannot keep phantom headroom.

## What is broken or missing

- **A receipt is a bare string with no lifecycle.** `recordWarehouseReceipt` accepts any
  inventory lot - eggs, milk, a seed lot, diesel - and does not require a storage
  structure, grain handling class or a warehouse identity. `eligibleCollateralFromState`
  then labels the total `grainWithReceiptsCents` even when it contains non-grain lots
  (`lender.ts:237-243`, `:299-305`). The lens promises "stored grain supported by a
  warehouse receipt"; the code implements "any lot with a marker".
- **No revocation or re-issuance.** The marker survives lot mutation, split, blending and
  donation; only lot disappearance drops it. There is no receipt expiry, warehouse id,
  capacity or grade check.
- **Diesel can be receipted and pledged but only at its fuel-gated value**, and a
  quarantined lot silently pledges zero rather than being refused at the receipt step;
  the agent learns the value only from the pledge response.
- **The receipt is free.** There is no fee, no inspection and no physical deposit step,
  so eligibility is purely an application-marker claim by the agent.

## Verdict for this stage

Partially functional: values are state-derived and live-lot-only, but the receipt does not
establish stored grain, and any product can become "grain collateral".

## Fixes

1. In `recordWarehouseReceipt`, require a grain/oilseed handling profile and a
   `storageStructureId` (the lot must be stored), and store the warehouse/structure id
   with the marker.
2. In `eligibleCollateralFromState`, count only lots whose product is grain/oilseed and
   whose storage structure is live; keep the field name honest.
3. Refuse a receipt on a lot that would resolve to zero collateral (held, quarantine,
   contaminated) instead of silently pledging zero.
4. Tie receipt revocation to lot consumption (or recompute by lot id, which already
   fails closed) and document the marker as ephemeral.

## Regression scenarios

- Positive: a stored No. 1 corn lot can be receipted and pledges `value x 60%`.
- Negative: an egg lot or an unstored field-pile lot is refused at `record_warehouse_receipt`
  with `INELIGIBLE_COLLATERAL`, and a quarantined lot is refused rather than valued zero.
