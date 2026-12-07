# Gate 9 — Settled and durable (grape vineyard)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Establishment posting | equipment debit / cash credit once (`perennial-blocks.ts:388-400`) | source-verified | Pass |
| Care posting | labor debit / cash credit once per guarded action (`536-543`) | source-verified | Pass |
| Sale posting | cash debit / crop_sales credit once, then `consumeInventoryQuantity` removes the lot (`1074-1096`) | source-verified | Pass |
| Disposal posting | losses debit / cash credit once (`1162-1176`) | source-verified | Pass |
| Removal posting | cash debit / equipment credit for salvage (`1236-1248`) | source-verified | Pass |
| Duplicate harvest | `ALREADY_HARVESTED` (`873-882`) and `DUPLICATE_LOT` (`884-886`) | source-verified | Pass |
| Duplicate sale | Lot consumed; retry returns `NO_SUCH_LOT` (`1040-1046`, `1092-1096`) | source-verified | Pass |
| Removal retry | `NO_PERENNIAL_BLOCK` after removal (`1200-1201`) | source-verified | Pass |
| Replay | Pure state transforms over persisted ledger; no wall-clock or hidden state in these functions | source-verified | Pass (source) |
| Removal residual basis | equipment is credited only salvage (`1236-1248`); the unrecovered `cost - salvage` is never posted to a loss account, so the equipment account retains a residual debit | source-verified | Gap |

## Gate verdict
**Partial.** Cash, receivables, inventory and NAV post once and survive replay. The removal
entry does not reconcile the removed asset basis, leaving a residual equipment balance; NAV is
unaffected (it reads structures, not the ledger equipment account), so this is an accounting
completeness gap rather than a money mint.
