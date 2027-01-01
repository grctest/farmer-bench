# Stage 10 — Sale economics by quality grade

## Scope

Verify spot reference 35 ¢/lb, the four acceptances (`spot_elevator`, `coop_contract`,
`direct_csa`, `food_hub`), that every outlet prices through `settledLotPriceCents`, that a
caller cannot set price, and that grade/moisture really move cash.

## Evidence matrix

| Claim | Evidence | Source anchor |
|---|---|---|
| Spot reference 35 ¢/lb | source-verified | `dry_bean.json#base_price`; scenario seeds market from catalog (`scenario.ts` `marketBasePrices`) |
| Channels accept dry bean | source-verified | `src/farmbench/catalog/data/markets/markets.json` (`crop_ids` for `spot_elevator`, `coop_contract`, `direct_csa`, `food_hub`) |
| Shared settled price authority | source-verified | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Grade discount table | source-verified | `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; re-exported from `market-sale-paths.ts` |
| Every crop outlet calls it | source-verified | `registry/markets.ts:1267`, `registry/markets-tool-sell-spot.ts:632`, `registry/markets-specialty.ts:1395`, `registry/market-channels.ts:1305`, `registry/logistics.ts:1886`, `engine/markets.ts:891`, `engine/lease-engine.ts:157` |
| Caller price ignored | source-verified | `settledLotPriceCents` ignores caller price; `sellSpotLot` validates against engine quote |
| 0.8× unsigned-contract fallback | source-verified | `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` includes `dry_bean`; `#CONTRACT_FALLBACK_FACTOR` 0.8; `#contractSettlementMode`; `crop-completion-harvest.ts:1038` |
| Settlement ticket waterfall | source-verified | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Severe moisture gate → sample/refusal | source-verified | `market-sale-paths.ts` (`severeMoisturePct`, `cropQualityRefusal`) |
| Direct-channel sale unit | **source-verified gap** | `engine/direct-channels.ts#channelSaleUnit` defaults `bu`; `market-channels.ts` `saleUnit`, `channelQuantity` (see F-04) |

## Trace

- **Exposed / Reachable** — `sell_spot`, `sell_direct`, `settle_elevator`,
  `haul_load`, `schedule_delivery`.
- **Executed** — every handler builds inputs from persisted lot quality and passes them
  to `settledLotPriceCents`; refusal returns zero payable and disposal.
- **Effective** — grade haircut, moisture dock (`dryBeanDockCentsPerLb`), splits/FM dock
  and severe gate move price; an unsigned lot takes the 0.8× fallback instead of minting
  a contract price.
- **Observable** — settlement ticket lines, `grade`, `priceCentsPerUnit`,
  `basePriceCentsPerUnit`, `saleUnit` returned.
- **Settled** — cash posted to `crop_sales`/`cash` via ledger; a refused lot cannot become
  cash.
- **Gap** — for `direct_csa`/`food_hub`, `saleUnit` is reported as `bu` and the capacity
  counter is measured in lb because the channel workspace has no `unit_by_crop.dry_bean`
  and `oilseedLbPerBushel('dry_bean')` is undefined (F-04).

## Verdict

**Mostly functional** (source-verified): pricing authority and contract fallback are
sound; the direct-channel unit/capacity readout is wrong for dry beans (F-04, Medium).
No runtime probe.

## Post-implementation addendum (2027-01-01)

F-04 is fixed: `direct_csa` and `food_hub` declare `"dry_bean": "lb"` in
`unit_by_crop`, and `channelSaleUnit` falls back to the catalog crop sale unit before
`'bu'`. Verdict: **Fully functional**. Evidence: `DB-17` in
`tests/unit/entity-readiness/crops-dry-bean.test.ts`.
