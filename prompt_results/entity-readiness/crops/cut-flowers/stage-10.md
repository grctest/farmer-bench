# Stage 10 — Sale economics by florist grade and bunch price

**Result: partially functional** (CF-A2 High economic; CF-A7 Low note on cooler headroom). Gates E/R/X/F/O/S pass; P partial.

## Trace

| Layer | Current evidence |
|---|---|
| Public tool / action | `sell_direct` (`tools/registry/market-channels.ts#466`) with channels `florist_direct`/`flower_cull`; `settle_florist_demand` (`tools/registry/diversification.ts#600`); `sell_spot` (rejects non-bu for flower lots via bushel-only gate); `sell_product` redirects flower lots to spot/direct. |
| Exposed / schema | `sell_direct` accepts `channel`, `crop`, `quantity`, `lotId`; capacity/accepted grades come from `markets.json`, not caller. `settle_florist_demand` echoes caller headroom/capacity/price keys in `ignoredArgs`. |
| Reachable | `channelSaleUnit` resolves `bunch` for flower ids even if a channel forgot to declare it; a named lot in the wrong unit is refused `UNIT_MISMATCH`; an ornamental lot cannot enter a non-flower channel (`market-channels.ts#647-666`). Grade eligibility: `florist_direct` accepts a/b/c, `flower_cull` accepts only cull, `directSaleEffectiveGrade` reads persisted grade. |
| Handler / engine | `settledLotPriceCents` (`market-sale-paths.ts#476`) is the payable authority: engine market quote × grade haircut, floored by lot book value, with refusal gate and no-contract check. `markets.ts#DEFAULT_PRICE_PROFILES.cut_flowers` = 650 c/bunch, `marketPriceUnit` = bunch. `floristDemandCapBunches`/`flowerDemandHeadroom`/`settleFloristDemand` price each taken bunch through `settledLotPriceCents` with the persisted grade (`flower-enterprise.ts#560-573`). |
| Grade economics | `grade-discounts.ts#GRADE_DISCOUNTS`: florist_a 0 < b 0.08 < c 0.22 < cull 0.65 — strictly increasing, so A earns more. `worstGrade` floors a stack to the deepest haircut. A cull cannot be relabelled to A (`persistedFlowerSaleGrade`, grade eligibility gate, `flowerLotHoldingFailed` → cull). |
| Capacity | `florist_direct` 2,400 bunch/day (`markets.json#107`); `settle_florist_demand` annual cap 120–480 (`flower-enterprise.ts#38-39/#430-445`); cooler 2,400 bunches (`infrastructure-assets.ts#374`). CF-A2. |
| Freight / liens / collections | `settledLotPriceCents` applies delivery-miss penalty and reputation; `lender.ts#lienSaleStatusForLot` blocks pledged lots; `marketing-contracts.ts#settleDueCollections` with buyer-default haircut; `CONTRACT_FALLBACK_FACTOR=0.8` for signed-crop fallback. |
| Persisted state / invariants | `flowerDemand.settlements` keyed `${yearIndex}:${cropId}:${day}` (once-only), `flowerDemandRolloverSnapshot`, ledger `crop_sales` credits, `finance.cashCents` recomputed from `accountBalanceCents`; ledger balance invariant. |
| Observation / alert | `get_storage_status` flower lots, `flowerEnterpriseObservation` (margin, cull share, grade ladder, demand/headroom), `FLOWER_SETTLEMENT` notice via `advanceFlowerEnterpriseNight`. |
| Ledger / NAV | Single `Florist sale <year/day>: <cropId>` posting (cash debit / crop_sales credit) or the direct-channel ledger; revenue feeds `cropRevenueCents` and NAV. |
| Evidence | **source-verified**; economics not runtime-probed. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Price per bunch, not bushel/pound | `markets.ts#DEFAULT_PRICE_PROFILES.cut_flowers.unit='bunch'`, `#marketPriceUnit` | source-verified |
| Every outlet prices persisted truth | `market-sale-paths.ts#settledLotPriceCents`; `market-channels.ts#sell_direct`; `diversification.ts#settle_florist_demand` | source-verified |
| A > b > c > cull | `grade-discounts.ts#GRADE_DISCOUNTS` | source-verified |
| No caller price/grade override | ignored-arg echo + `persistedFlowerSaleGrade` + `settledLotPriceCents` | source-verified |
| Cull cannot be relabelled / double-sold | grade eligibility, `bushelOnlyLotBlock`, once-key `${year}:${crop}:${day}`, lien guard | source-verified |
| Demand/throughput far below acre output | `flower-enterprise.ts#38-39/#430-445` vs `cut_flowers.json#yield_ceiling`, `markets.json#107`, `infrastructure-assets.ts#374` | source-verified (arithmetic) |

**Finding CF-A2 (High, economic)** — see `findings-and-fixes.md`. The loop is functional and
anti-mint safe; the concern is realised volume/revenue, not an exploit.
