# Gate 9 — Settled and durable (strawberry planting)

## Trace tuple

| Element | Current source | Evidence | Verdict |
|---|---|---|---|
| Establishment posting | equipment debit / cash credit once (`perennial-blocks.ts:388-400`) | source-verified | Pass |
| Care posting | labor debit / cash credit once (`536-543`) | source-verified | Pass |
| Sale posting | cash debit / crop_sales credit + lot consumption (`1074-1096`) | source-verified | Pass |
| Disposal posting | losses debit / cash credit (`1162-1176`) | source-verified | Pass |
| Removal posting | cash debit / equipment credit salvage (`1236-1248`) | source-verified | Pass |
| Duplicate harvest | `ALREADY_HARVESTED` / `DUPLICATE_LOT` (`873-886`) | source-verified | Pass |
| Duplicate sale | retry `NO_SUCH_LOT` (`1040-1046,1092-1096`) | source-verified | Pass |
| Removal retry | `NO_PERENNIAL_BLOCK` (`1200-1201`) | source-verified | Pass |
| Replay | Pure state transforms; no wall-clock or hidden state | source-verified | Pass (source) |
| Removal residual basis | equipment credited only salvage; `cost - salvage` never posted to loss (`1236-1248`) | source-verified | Gap |

## Gate verdict
**Partial.** Cash/inventory/NAV post once and replay cleanly; removal leaves a residual
equipment balance (accounting completeness, not a mint).

Enhancement pass note: the duplicate-harvest guard is per block instance. Selling the lot,
removing the block and re-establishing on the same field in the same year resets `yieldHistory`
and the lot-id guard, so the row above is Pass-with-bypass; see STRAWBERRY-NEW-01 in
`findings-and-fixes.md`.
