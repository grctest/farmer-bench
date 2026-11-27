# Stage 5: Spoilage

Does `EXPIRED_PRODUCT` reject an out-of-date lot before any cash is posted?

## Design intent

lat.md/compliance-trade#Food safety: shelf life and spoilage rejection block a sale.

## Source-verified evidence

- `advanceProcessingNight` (`value-added-processing.ts:824-895`, called by `src/farmbench/engine/labor-system.ts:84,691`) marks a batch `spoiled` when `now >= producedDay + shelfLifeDays` and posts a cash-neutral inventory/loss haircut.
- `sellFinishedGoodLot` rejects any finished lot whose batch has `spoiled === true` with `EXPIRED_PRODUCT` before `sellSpotLot` (`:144-148`).
- But `gradedLotSaleGate` (`value-added-processing.ts:332-358`) also returns `EXPIRED_PRODUCT` for a `gradedSpoiled` graded crop lot, and `sellFinishedGoodLot` remaps every non-withdrawal block to `RESIDUE_REJECTED` (`markets.ts:171-179`), so a spoiled graded lot is rejected with the wrong code.

## Verdict

PARTIAL — true finished lots are rejected with `EXPIRED_PRODUCT`; graded spoilage is mislabelled.

## Finding (MEDIUM)

A graded spoiled lot is blocked but reports `RESIDUE_REJECTED` instead of `EXPIRED_PRODUCT`, so an agent cannot distinguish spoilage from a residue hold.

**Evidence:** value-added-processing.ts:332-339; markets.ts:171-179

**Fix:** Map `saleBlock === 'EXPIRED_PRODUCT'` to `EXPIRED_PRODUCT` in the `sellFinishedGoodLot` branch (keep `WITHDRAWAL_ACTIVE` as is).

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
