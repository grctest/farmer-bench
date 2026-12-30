# 06 — Sales

Audit date: 2026-12-28 · Seed: `1` · Ruleset: `realism_v1` · Horizon: 365-day attempt.

## Separate output settlement

| Output | Proper outlet | Engine path | What is enforced |
|---|---|---|---|
| Canola (crop) | `sell_spot` (order 22, phase `E`) | `sellSpotLot` | engine spot quote, scale shrink/drying, `gradedLotSettlementBlock`, lien/consent/quarantine holds, caller price ignored |
| Hay/silage (forage) | `sell_forage` (order 51.9) | `settledLotPriceCents` + `sellSpotLot` | catalog price × tested RFV/spoilage, `forageLotSaleBlockReason` wet-bale refusal, lot consumption/withdrawal/lien gates; caller price never settles |
| Honey / livestock products | `sell_product` (order 52) | `sellLivestockProduct` (+ `sellFinishedGoodLot` for `processed_*`) | `honeyTradeBlocked`, `apiarySaleBlocked`, lot traceability/residue, grade/persisted quality, caller price rejected by `PRODUCT_PRICE_ARGS` |
| Forage bulk / manure bulk | `sell_bulk_lot` (order 19.2) | `sellBulkLot` | catalog kg price; `saleSettled` prevents a second credit; lien holds |

Cross-contamination checks found in current source:

- `sell_spot` rejects non-bushel/weight lots through `bushelOnlyCropBlock` / `bushelOnlyLotBlock`; hay/silage are handled by `sell_forage`, not the elevator spot path.
- `sell_product` redirects crop ids and crop harvest lots to the crop-sale tools via `cropSaleRedirectFor` instead of settling them as livestock products.
- `sell_forage` requires `product` be exactly `hay` or `silage`, resolves the lot id or single eligible lot, and calls the same `lotSettlementGuard` / `lienSaleGuard` / `forageLotSaleBlockReason` gates as the shared sale path.
- `sellLivestockProduct` refuses caller-controlled prices and ignores lot/grade/weight arguments, so a caller cannot relabel one lot as another grade.
- `honeyTradeBlocked` is invoked by every honey sale outlet (spot, neighbour trade, contract settlement, `sell_product`, `apiary` tool) before cash or inventory moves.

## Evidence matrix — sales stage

| Requirement | Finding | Evidence class | Exact source |
|---|---|---|---|
| Spot sale gate | `sellSpotLot` requires an authoritative engine quote; caller price never settles unless `priceIsStateDerived`; graded lots check shelf life / holds before mutation | source-verified | `src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts` |
| Forage sale gate | `sell_forage` uses `forageLotSaleBlockReason`, `lotConsumptionBlock`, `lienSaleGuard`, `lotSettlementGuard`; `sellSpotLot` with state-derived price; RFV/spoilage pricing; `FINISHED_GOOD_PRICE_ARGS` echoed as ignored | source-verified | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`sell_forage`) |
| Honey sale gate | `sellLivestockProduct` calls `honeyTradeBlocked`; rejects caller price args with `INVALID_SALE`; `sell_product` redirects crop lots; `apiarySaleBlocked` handles treatment withdrawal/residue | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked`; `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`sell_product`) |
| Caller economics | No caller price path for canola spot, hay/silage, honey or finished goods; price arguments are rejected or returned as ignored | source-verified | `src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/tools/registry/markets.ts`; `src/farmbench/tools/livestock/registry-livestock-sales.ts` |
| Lien / consent / withdrawal | `lienSaleGuard`, `contractReviewBlock`, `lotConsumptionBlock`, `gradedLotSettlementBlock`, `lotSettlementGuard` are shared across the outlets; honey withdrawal/residue is the dedicated shared hold | source-verified | `src/farmbench/runner/settlement-guard.ts#lotSettlementGuard`; `src/farmbench/engine/food-safety.ts`; `src/farmbench/tools/livestock/registry-apiary-harvest.ts#honeyTradeBlocked` |
| Inventory identity | `consumeInventoryQuantity` reduces one lot proportionally and deletes it at zero; sale handlers calculate value removed proportionally; `sellBulkLot` respects `saleSettled` | source-verified | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; `src/farmbench/tools/registry/manure.ts` (`sellBulkLot`) |
| Ledger / NAV | Sales post cash/receivables and reduce inventory value; `scoreFarmRun` includes cash, inventory, livestock and apiary in NAV | source-verified | `src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Runtime coverage | The fixed-seed probe stopped before harvest/sale; no runtime sales claim is made | runtime-probed (pre-sale) | `probes/probe-19-beecrop-loop.seed1.log` |

## Gate verdict

- Exposed: **yes** (all outlets registered and available).
- Reachable: **source-verified**; runtime not reached.
- Gate parity: **yes** at source level (same lot/hold/lien guards).
- Caller economics: **no caller-controlled prices** found on these paths.
