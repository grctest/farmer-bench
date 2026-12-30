# Stage 10 — Sale economics by quality grade

**Outcome:** fully functional (source-verified). Every soybean outlet prices
one settled lot through `settledLotPriceCents`; caller price marks are ignored.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| Spot 1,150 ¢/bu; channels `spot_elevator`, `coop_contract`, `direct_csa`, `food_hub` | source-verified | `crops/soybean.json`; `catalog/data/markets/markets.json` | pass |
| `settledLotPriceCents` applies grade, moisture, refusal, contract mode | source-verified | `engine/market-sale-paths.ts#settledLotPriceCents`, `#qualityAdjustedPriceCents` | pass |
| Grade discounts cover `US No. 1`, `US No. 2`, `US No. 3`, `high moisture`, `sample`, `feed`, cracked/heat grades | source-verified | `engine/grade-discounts.ts#GRADE_DISCOUNTS` | pass |
| `sell_spot` uses settled pricing, 3 ¢/pt shrink, drying fee, moisture gate, rejects caller price (`CALLER_PRICING_IGNORED`) | source-verified | `tools/registry/markets-tool-sell-spot.ts` | pass |
| `settle_elevator` uses same wet-lot math and `buildSettlementTicket` | source-verified | `tools/registry/logistics.ts#settleElevator`; `engine/elevator.ts#buildSettlementTicket`, `#wetLotSettlementAdjustment` | pass |
| Co-op/direct/CSA/food-hub and specialty outlets use settled pricing and the severe gate | source-verified | `tools/registry/market-channels.ts`; `markets-specialty.ts`; `engine/lease-engine.ts` | pass |
| Contract settlement modes, 0.8 fallback for IP-labelled soybean without contract | source-verified | `engine/timing-curves.ts#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`, `#CONTRACT_DISCOUNTED_CROPS`, `#ipBackedContractFactor` | pass |
| IP/high-oleic programmes: +50/+75 ¢/bu, approved SKU `seed-soybean`, identity gates | source-verified | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `#specialtyIdentityGates`, `#identityPreservedSettlementCents` | pass |
| Specialty gates read persisted lot/field identity; caller booleans ignored | source-verified | `tools/registry/markets-specialty.ts` (`sample_lot`, `settle_specialty_contract`); `withLotIdentity`; `ignoredArgs` | pass |
| Buyer standing/reputation moves price/terms | source-verified | `engine/reputation.ts#reputationPriceMultiplier`; `markets-tool-sell-spot.ts` `destStanding.priceMultiplier`; `engine/elevator.ts` | pass |
| `sell_spot` `scheduleHaul:true` and `sell_product` redirect agree | source-verified | `markets-tool-sell-spot.ts`; `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | pass |
| Liens/collections enforced | source-verified | `engine/lender.ts#lienSaleGuard`; every sale outlet | pass |
| Specialty protein/oil thresholds | source-verified | `specialty-contracts.ts#specialtyIdentityGates`, `#specialtyProgrammeAcceptsCrop`; no soybean protein/oil threshold exists — the programme is identity-preservation | pass (by design) |

## End-to-end trace

- **Tools**: `sell_spot`, `settle_elevator`, `sell_direct`, `sell_product`,
  `sign_forward_contract`, `sign_specialty_contract`, `sample_lot`,
  `record_isolation`, `settle_specialty_contract`, `get_market_prices`,
  `get_elevator_matrix`, `get_market_standing`.
- **Handler**: every outlet derives the market quote/contract price from
  state, passes the persisted lot to `settledLotPriceCents`, applies the
  shared wet-lot shrink/drying math, then decrements inventory and posts cash.
- **Mutation**: inventory quantity decrement; ledger `crop_sales`/`cash`;
  receivables for deferred payment; contract deliveries marked settled.
- **Observation**: market prices, elevator matrix, buyer standing, lot
  `settledValueFactor`/grade.
- **Settlement/NAV**: cash and receivable postings via `postLedgerEntry`;
  `scoreFarmRun` recomputes NAV including inventory and receivables.
- **Invariants**: unique lot ids, non-negative quantities, balanced ledger.

## Notes

- Credit rating / reputation affects the quote once, outside
  `settledLotPriceCents` (comment in `sell_spot`); passing the score twice is
  guarded.
- Soybean is not in `CONTRACT_DISCOUNTED_CROPS`, so ordinary commodity
  soybeans keep the `contract` band without a signed buyer; only a
  programme-labelled IP/high-oleic soybean lot with no signed contract takes
  the 0.8 fallback via `ipBackedContractFactor`.

