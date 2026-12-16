# Stage 6 - Sale

Verdict: **Fully functional**.

Goal: `sell_forage` for hay or silage with lot selection, quantity units, catalog price, tested-RFV adjustment, caller-price rejection, lien gate, exact inventory consumption and one cash posting.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `sell_forage` (`src/farmbench/tools/registry/markets.ts:690`), not `sell_spot` | source-verified |
| Lot selection | lot's persisted `storageQuality.cropId` preferred; a conflicting caller `cropId` echoed as ignored (F23-01 resolved) | source-verified |
| Sale block | `forageLotSaleBlockReason` (`src/farmbench/engine/forage.ts:319`) and the forage price factor | source-verified |
| Unit/quantity | kg lots; integer/fractional mass rules through `sellSpotLot` precision checks where shared | source-verified |
| Price | catalog-derived with RFV adjustment; caller price keys not read | source-verified |
| Lien | `lienSaleGuard` before sale | source-verified |
| Inventory | `consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts`) consumes exactly the sold lot | source-verified |
| Cash | one balanced ledger posting; `finance.cashCents` from the ledger | source-verified |

## Gate Results

All applicable gates pass: one lot, one price authority, one posting, with a specific refusal path.

No findings at this stage.
