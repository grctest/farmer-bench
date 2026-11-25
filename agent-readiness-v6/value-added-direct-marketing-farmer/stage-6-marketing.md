# Stage 6 — Marketing

Stage verdict: Partially functional — prices are engine-controlled and cash posts once, but the direct channel omits the lineage/withdrawal gate enforced by `sell_product` and specialty settlement.

## Scope

`sell_direct` and `sell_product` for `processed_*` lots, specialty contracts, standing/capacity, certification, caller-price rejection, and `settleDueCollections`. `send_to_processing` is a livestock-carcass receivable path, not a finished-good sale.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`sell_product`); `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (`sell_direct`); `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` | source-verified |
| Provider schema / fallback / aliases | `product`/`productId`, `lotId`/`lot_id`, `qty`/`quantity` aliases; caller price args recorded in `ignoredArgs` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `sell_product` -> `sellFinishedGoodLot`; `sell_direct` -> `sellSpotLot` with `basePrice = finishedPrice`; specialty settles by lot | source-verified |
| Engine mutation | `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` (specialty only); `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock` (`sell_product`); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` collects receivables through Night | source-verified |
| Persisted state / invariants | lien guard via `src/farmbench/engine/lender.ts#lienSaleGuard`; direct daily counters in `extendedSystems.marketSalePaths` | source-verified |
| Observation | `get_value_added_status` shows engine price/expected revenue; standing/capacity in `sell_direct` response | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` posts cash/receivables once; `src/farmbench/engine/scoring.ts#computeDetailedNav` reads cash | source-verified |

## Positive path

Each outlet uses `finishedGoodPriceCentsPerKg(product)` to derive price and records caller price arguments as ignored. `sell_product` checks spoilage, lineage, `finishedGoodSaleBlock` (traceability + withdrawal), and liens; specialty calls `finishedGoodSaleGate` and enforces delivery/IP terms; `sell_direct` enforces channel standing/daily capacity and spoilage.

## Negative / guard path

`EXPIRED_PRODUCT`, `UNKNOWN_LOT`, `RESIDUE_REJECTED`/`WITHDRAWAL_ACTIVE`, `SALE_REQUIRES_LIEN_RELEASE`, `CAPACITY_EXCEEDED`, and `INSUFFICIENT_INVENTORY` guard the outlets. In `sell_direct`'s `finishedPrice` branch, however, only spoilage is checked: a processed lot with incomplete lineage or an active withdrawal can settle there, unlike the other two outlets.

## Source citations

- `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`sellFinishedGoodLot`), `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (`sell_direct`), `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`
- `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate`, `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock`, `#traceabilityComplete`, `#matchingWithdrawalActive`
- `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`

## Findings

- **F10-01 (High)** — `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` `sell_direct` `finishedPrice` branch omits `finishedGoodSaleGate`, so withdrawal/traceability gates are not uniform across finished-good outlets. See findings-and-fixes.md.
