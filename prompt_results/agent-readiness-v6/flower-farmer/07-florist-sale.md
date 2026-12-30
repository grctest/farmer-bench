# Stage 7 — Florist sale

Audit context: seed `--seed 1` (recorded; not probed), ruleset `realism_v1`, opening scenario `standard`, 40-acre `F-001` (two 20-acre zones), horizon 365 days / 1,460 ticks. Evidence class: `source-verified`.

Scope: `sell_direct` and `sell_product` with `get_market_channels`/`get_market_standing`; verify channel acceptance, standing and capacity, caller-price rejection through `settledLotPriceCents`, buyer standing, cash versus receivable posting, and one-time inventory consumption.

## Verdict

**Wired end-to-end, unreachable at opening scale.** Every gate is implemented and consistent across the outlet paths, but every flower sale path requires a cooler-held lot, which FF-06 blocks. Buyers' needs: `sell_direct` is the working outlet; `sell_product` is a redirect-only rejection for raw crop lots.

## Evidence matrix

| Gate | Required | Public tool/action + schema | Registration / availability | Handler / engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed — sell_direct | `sell_direct` (`channel`, `crop`, `quantity`, `lotId`) | `marketChannelsToolEntries` | phase `M/A/E` | channel lookup + gates → `sell_direct` mutation | — | direct sales counter (day-scoped) | `get_market_standing` | cash / crop_sales | `tools/registry/market-channels.ts#marketChannelsToolEntries` (`sell_direct` ~line 499) | source-verified | Pass |
| Channel acceptance | `florist_direct` accepts `florist_a/b/c`; `flower_cull` only `cull` | `get_market_channels` | — | `channelAcceptsGrade`, `isCullChannel`, `channel_unit = bunch` | — | — | channel rows show `accepted_grades` | — | `catalog/data/markets/markets.json` lines 100–132 | source-verified | Pass |
| Capacity | 2,400 bunches/day florist, 900/day cull | `get_market_channels` shows `remainingCapacity` | — | `directCapacityRemaining(capacity, channelSoldToday)` uses the day-scoped channel total; unit copied from the channel | — | `extendedSystems.marketSalePaths.directSales` keyed day/crop/unit | `get_market_standing` | — | `engine/direct-channels.ts#directCapacityRemaining`, `directSalesCounterKey` | source-verified | Pass |
| Pricing authority | caller price/grade ignored | `sell_direct` schema does not require price | — | `directSalePriceCents(basePrice, premium, standing)` → `settledLotPriceCents({grade, marketPriceCentsPerUnit, ...})`; caller keys echoed in `ignoredArgs` | — | — | — | payable cash = quote × qty; book value is a cost basis for graded/positive-premium channels | `engine/market-sale-paths.ts#settledLotPriceCents`, `engine/direct-channels.ts#directSalePriceCents` | source-verified | Pass |
| Grade from state | persists; Night downgrade reaches cash | — | — | `directSaleEffectiveGrade` reads `persistedFlowerSaleGrade` and `flowerLotHoldingFailed` (failed cooler → cull) | `advanceStoredCropQuality` | `storageQuality.flowerQuality.grade` | lot readout `flowerGrade` | grade discount (0/8/22/65%) | `engine/flower-quality.ts#persistedFlowerSaleGrade`, `observe-views.ts` | source-verified | Pass |
| Cooling gate | lot must be in a serviceable cooler | `sell_direct` | — | `flowerLotCoolingGate(state, lot)` → `COOLING_REQUIRED` with `manage_storage action=hold_flowers` | — | `lot.storageStructureId` | alert | no cash | `engine/infrastructure-assets.ts#flowerLotCoolingGate` | source-verified | Pass (but unreachable per FF-06) |
| Buyer standing | standing affects price, blacklist blocks | `get_market_standing` | — | `buyerStandingBlock` → `BUYER_SUSPENDED`; `getBuyerStanding`, `recordBuyerSale`, `directStandingDelta` on fulfilment | — | `counterpartyStanding` | standing readout | price multiplier applied once via channel quote | `engine/buyer-standing.ts#buyerStandingBlock` (208), `recordBuyerSale` | source-verified | Pass |
| One-time consumption | inventory consumed once; no double sale | `get_inventory` | — | inventory quantity decremented; `passedToFill`/receipt guards | — | `inventory` | — | — | `market-channels.ts` sell_direct body ~lines 1036–1150 | source-verified | Pass |
| `sell_product` | cannot double-settle raw crop | `sell_product` | phase `M/A/E` | crop id / harvest lot detected → `cropSaleRedirectFor` → `VALIDATION_ERROR` with redirect | — | — | redirect payload to `sell_spot`/`sell_direct` | no cash | `tools/registry/markets.ts` lines 1436–1445 | source-verified | Pass (redirect; note FF-09 alert) |
| `settle_florist_demand` | secondary bulk settlement | `settle_florist_demand` (`cropId`, `quantity`) | `diversificationToolEntries` order 136.6, phase `M/A/E` | `settleFloristDemand`; annual headroom from `floristDemandCapBunches` (120–480/y); refuses `CAPACITY_EXCEEDED`, `ALREADY_SETTLED`, `COOLING_REQUIRED`, `QUALITY_REFUSED`; unsold remainder culled | — | `extendedSystems.flowerDemand.settlements` | `flowerEnterprise` headroom | cash/crop_sales; Night settlement notice | `engine/flower-enterprise.ts#settleFloristDemand` (478) | source-verified | Pass |
| Cull outlet | refused/cull bunches have a paid exit | `sell_direct channel=flower_cull` | — | `flower_cull` accepts `cull`, −60% premium; `disposeFlowerLot` charges 25 c/bunch when no outlet | — | inventory removed | alert `UNACCEPTED_GRADE` | losses/25 c per bunch | `engine/flower-enterprise.ts#disposeFlowerLot` (695) | source-verified | Pass (FF-03 resolved) |

## Trace notes

- `directSalePriceCents` embeds the channel premium scaled by standing, and `settledLotPriceCents` is passed that already-scaled channel price (plus `deliveryMissPenaltyCents` once) — no double standing multiplier.
- The two sale routes share the same persisted grade reader (`persistedFlowerSaleGrade`) and the same cooler gate, so a Night downgrade reaches cash in both.
- The `settle_florist_demand` path enforces an annual demand cap of 120–480 bunches per crop per year, far below the 2,400/day `florist_direct` channel; the channel is the realistic outlet, the tool is the annual demand contract.
- `get_market_standing` exposes `directSales`/`counterpartyStanding`; `get_market_channels` exposes the live `remainingCapacity` and `buyerStanding`.

