# Stage 10 — Sale economics by florist grade and bunch price

**Gate result:** Exposed ✓ (generic sale tools) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (CF-03, CF-06, CF-09).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/enterprise-economics.md#Chains and sale paths`, `lat.md/marketing-channels.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `settledLotPriceCents` is the caller-proof price authority (book value capped by graded quote) | `engine/market-sale-paths.ts#settledLotPriceCents:123-208` | source-verified | Effective ✓ (generic) |
| Grade haircuts are read from one canonical table | `market-sale-paths.ts#GRADE_DISCOUNTS:46-47`; `grade-discounts.ts#GRADE_DISCOUNTS:19` | source-verified | Effective ✓ (generic) |
| `buildSettlementTicket` prices grain loads (bu, drying, shrink) | `engine/elevator.ts#buildSettlementTicket:842` | source-verified | Effective (grain only) |
| Four outlets exist (`sell_spot`, `sell_direct`, `sell_product`, contracts) | `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries:94`; `market-channels.ts#marketChannelsToolEntries` | source-verified | Exposed ✓ |
| No florist grade rows (a/b/c/cull) and no per-bunch base price | `grade-discounts.ts:19-56`; `engine/markets.ts#BASE_PRICES_CENTS:181` | source-verified | **Effective ✗** (CF-06) |
| No flower lot can reach an outlet (no crop id, no bunch lot) | `schemas.ts:43`; `harvest.ts:538` | source-verified | Reachable ✗ (CF-01/03) |
| No demand cap or unsigned-buyer fallback for flowers | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:968-990`, `#contractSettlementMode:1004`; `direct-channels.ts#directCapacityRemaining:47` | source-verified | Effective ✗ (CF-09) |
| Lien gate is live at sale for pledged assets | `engine/lender.ts#lienSaleGuard:661-669`; `core/errors.ts:52,98` | source-verified | Effective (no flower sale) |

## Full trace

- **Public tool / action + schema.** `sell_spot` (`markets`, phase `E`, caller `crop` and `signalRef`, no price argument) at `markets-tool-sell-spot.ts:94`; `sell_direct`/`sell_product`/contract tools in `market-channels.ts` and `markets-specialty.ts`. `sell_product` is livestock-only for crop products per `lat.md/tool-catalog.md:29`.
- **Registration / availability predicate.** `tools/registry.ts:578,714`; sales require a real inventory lot with a known `productId`; no flower lot exists.
- **Handler.** `sellSpotLot` (`engine/markets.ts`) calls `settledLotPriceCents:123`, applies `lienSaleGuard:661`, posts cash/receivables through `postLedgerEntry:141`. No flower branch.
- **Engine mutation.** Generic sale consumes the lot and posts once; a flower lot cannot be priced because its grade/price rows do not exist.
- **Scheduler / Night caller.** `engine/tick.ts:26-43` markets slot; `marketing-contracts.ts#settleDueCollections` collects receivables for known channels.
- **Persisted state and invariants.** Receivables, cash, inventory and NAV validated by `assertStateInvariants:102`, `assertWithholdingReconciled` (`labor.ts:221`). No flower receivable.
- **Observation / alert.** `SaleableLotObservation` (`observe-views.ts:352-407`) shows net quote and enabling tool for existing lots; no flower lot.
- **Ledger / NAV settlement.** `buildSettlementTicket:842` and `postLedgerEntry:141` are live for grain; no bunch settlement exists.
- **Exact symbols.** `market-sale-paths.ts:46,123`; `grade-discounts.ts:19`; `elevator.ts:842`; `markets-tool-sell-spot.ts:94`; `markets.ts:181`; `timing-curves.ts:968,1004`; `lender.ts:661`.

## Defects

CF-06 (High): grade a/b/c/cull and cents-per-bunch price are absent, so even a hypothetical flower lot has no payable price. CF-09 (High): no florist demand cap or unsold fallback. CF-03 (Critical): no flower lot to sell.
