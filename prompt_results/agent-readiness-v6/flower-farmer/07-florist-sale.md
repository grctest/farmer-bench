# Stage 7 - Florist sale

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** Flower bunches settle only through crop-scoped direct channels whose capacity unit, accepted grades, lot unit and price unit agree; caller prices are ignored, buyer standing gates the sale, and inventory is consumed once.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `sell_direct` | markets group | markets entry | consumes lot | - | inventory | - | cash | `tools/registry/markets.ts#marketsToolEntries` | source-verified |
| Exposed | `sell_product` | markets group | product path | consumes lot | - | inventory | - | cash | `tools/registry/markets.ts#marketsToolEntries` | source-verified |
| Exposed | `get_market_channels` | market-channels group | `marketChannelsToolEntries` | none | - | catalog | channel rows | - | `tools/registry/market-channels.ts#marketChannelsToolEntries` | source-verified |
| Exposed | `get_market_standing` | markets group | standing read | none | - | reputation/standing | - | - | `engine/buyer-standing.ts#getBuyerStanding` | source-verified |
| Effective | channel acceptance | `florist_direct` florist_a/b/c bunches; `flower_cull` cull only | - | refuses wrong unit/grade | - | - | rejection code | - | `catalog/data/markets/markets.json:101-130` | source-verified |
| Effective | capacity | 2,400 bunches/day florist; 900 cull | `directCapacityRemaining` | consumes capacity | - | daily sold | - | - | `engine/direct-channels.ts:115-126` | source-verified |
| Effective | price | - | `directSalePriceCents` | 18% premium, standing-adjusted; -60% cull | - | - | - | cash | `direct-channels.ts:101-112`; `markets.json` | source-verified |
| Effective | caller price rejection | - | `settledLotPriceCents` | ignores caller price | - | - | `ignoredArgs` | - | `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Effective | buyer block | - | `buyerStandingBlock` | refuses suspended buyer | - | - | `BUYER_SUSPENDED` + appeal tool | - | `buyer-standing.ts#buyerStandingBlock` | source-verified |
| Effective | traceability | - | `traceabilityComplete` | gate | - | lot lineage | - | - | `food-safety.ts#traceabilityComplete` | source-verified |
| Settled | inventory once | - | lot consumption | once | - | inventory | - | cash/crop_sales | `storage-logistics.ts#consumeInventoryQuantity` | source-verified |
| Durable | graded gate | - | `gradedLotSaleGate` | blocks expired | - | graded lot | - | - | `value-added-processing.ts#gradedLotSaleGate` | source-verified |

## Trace

- `florist_direct` is a direct channel for both flower crops with an 18% premium, 2,400 bunches/day, a morning slot, florist_a/b/c grades and 2 labour minutes/bunch; `flower_cull` pays -60% for cull bunches in the afternoon at 900/day (`markets.json:101-130`).
- Settlement resolves the channel-scoped price and ignores caller price aliases (`market-sale-paths.ts#settledLotPriceCents`), checks buyer standing (`buyer-standing.ts#buyerStandingBlock`) and consumes the lot once through the shared inventory helper.
- Capacity is a daily counter (`direct-channels.ts:115-126`), so a second sale the same day sees the remainder.
- Expired graded lots are blocked before sale (`value-added-processing.ts#gradedLotSaleGate`), and an untraceable lot is refused by the shared wait/traceability gates.

No finding at this stage; channel magnitudes are covered by FL-01.
