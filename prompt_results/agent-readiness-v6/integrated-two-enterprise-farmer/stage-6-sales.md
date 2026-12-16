# Stage 6 - Sales

Verdict: **Fully functional**.

Goal: both outputs settle through their proper outlets without cross-contaminating lots or bypassing withdrawal, lien or quality gates.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Grain | `sell_spot` -> `sellSpotLot` (`src/farmbench/engine/markets.ts`) by lot id | source-verified |
| Forage | `sell_forage` (`src/farmbench/tools/registry/markets.ts:690`) with `forageLotSaleBlockReason` | source-verified |
| Livestock products | `sellLivestockProduct` (`registry-livestock-sales.ts:461`) with species resolution | source-verified |
| Honey | apiary harvest + `sell_product`/`honey_extracted` through `neighbourSaleBlock` and `honeyTradeBlocked` | source-verified |
| Shared gates | `livestockSaleGate` (`livestock-sale-gate.ts:471`), `settledLotPriceCents`, lien `lienSaleGuard`, withdrawal/standstill/quarantine | source-verified |
| Lot isolation | per-lot product/unit identity; `consumeInventoryQuantity` (`storage-logistics.ts`) consumes exactly one lot | source-verified |
| Caller prices | ignored/echoed by every priced sale path | source-verified |
| NAV | `scoreFarmRun` includes inventory and livestock in both bases | source-verified |

## Gate results

All applicable gates pass: same gates across outlets, integer quantities, one settlement per lot.

No findings at this stage.
