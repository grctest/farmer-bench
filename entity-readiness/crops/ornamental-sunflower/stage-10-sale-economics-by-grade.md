# Stage 10 — Sale economics by florist grade and bunch price

**Gate result:** Exposed ✓ (generic sale tools) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SF-03, SF-07, SF-09, SF-12).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/marketing-channels.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `settledLotPriceCents` is caller-proof and caps book value by graded quote | `market-sale-paths.ts#settledLotPriceCents:123-208` | source-verified | Effective ✓ (generic) |
| Canonical grade haircuts are shared from one table | `market-sale-paths.ts#GRADE_DISCOUNTS:46`; `grade-discounts.ts:19` | source-verified | Effective ✓ (generic) |
| `spotQuoteForLot` derives the quote from `marketCrop`/`marketPrice` | `engine/markets.ts#marketCrop:535`, `#spotQuoteForLot:598-650` | source-verified | Effective (no stem lot) |
| Oilseed 25¢/lb × 2,200 lb/ac is the mispricing trap | `catalog/data/crops/sunflower.json` (`base_price`, `yield_ceiling`) | source-verified | **Effective ✗** (SF-07) |
| No florist a/b/c/cull rows and no cents-per-bunch price | `grade-discounts.ts:19-56`; `markets.ts#BASE_PRICES_CENTS:181` | source-verified | Effective ✗ (SF-07) |
| No demand cap/fallback for stems | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:968-990`; `direct-channels.ts#directCapacityRemaining:47` | source-verified | Effective ✗ (SF-12) |
| Lien gate is live generically | `lender.ts#lienSaleGuard:661-669`; `core/errors.ts:52,98` | source-verified | Effective (no flower sale) |

## Full trace

- **Public tool / action + schema.** `sell_spot` (`markets-tool-sell-spot.ts#sellSpotToolEntries:94`, no price argument), `sell_direct`, `sell_product` (livestock-only for crops per `lat.md/tool-catalog.md:29`), florist/contract channels in `market-channels.ts`/`markets-specialty.ts`.
- **Registration / availability predicate.** `registry.ts:578,714`; sale requires a live lot with a resolvable `productId`; no stem lot exists.
- **Handler.** `spotQuoteForLot:598` → `settledLotPriceCents:123`; `lienSaleGuard:661`; `postLedgerEntry:141`. No stem branch.
- **Engine mutation.** Generic sale consumes the lot and posts once; a stem lot cannot be priced on a bunch basis.
- **Scheduler / Night caller.** `tick.ts:26-43` markets slot; `marketing-contracts.ts#settleDueCollections`.
- **Persisted state and invariants.** Receivables/cash/inventory/NAV validated at `state/invariants.ts:102`, `labor.ts#assertWithholdingReconciled:221`. No stem receivable.
- **Observation / alert.** `SaleableLotObservation` (`observe-views.ts:352-407`) for existing lots only.
- **Ledger / NAV settlement.** `elevator.ts#buildSettlementTicket:842` is grain-specific; no bunch settlement.
- **Exact symbols.** `market-sale-paths.ts:46,123`; `markets.ts:181,535,598`; `grade-discounts.ts:19`; `crops/sunflower.json`; `timing-curves.ts:968`; `lender.ts:661`.

## Defects

SF-07 (High): no florist grade/price; the oilseed basis must be explicitly excluded. SF-09 (High): `marketCrop` must never alias stems to oilseed. SF-12 (Medium): no demand cap.
