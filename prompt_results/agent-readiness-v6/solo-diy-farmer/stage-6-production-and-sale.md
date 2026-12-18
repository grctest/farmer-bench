# Stage 6 - Production and sale

Persona: solo owner-operator, no employees. Seed `1`, ruleset `realism_v1`, standard opening, 365-day horizon (no run executed).
Verdict: **Partially functional** (the grain and egg paths reach the sale gates with engine-derived prices; the committed no-hire year records no harvest, and pumpkin hand-harvest pricing is dead).

## Scope

The solo farm's production (the `corn_early`/`soybean` rotation on `F-001` plus the opening layer flock), a public path to a sellable lot, delivery or direct sale, cash/receivable, inventory reduction and NAV - including every applicable sale gate and rejection recovery.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `plant_field` | `src/farmbench/tools/registry/field-work.ts:291`, phase `M/A/E` | planting work order + seed settlement | stand created on completion | scheduler consumes seed at bind | stand, seed lot, soil | window/frost warnings | seed expense | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Exposed | `harvest_field` | `field-work.ts:646` | harvest work order; hand-harvest soft gate | lot minted on completion | scheduler | stand cleared, inventory lot | `FROST_RISK`, hand-harvest QUEUED | harvest cost | `src/farmbench/engine/harvest.ts#harvestToInventory` | source-verified |
| Exposed | `manage_storage` (`dry_batch`, `store`) | `src/farmbench/tools/registry/storage.ts` | drying/storage | moisture, storage quality, bins | Night spoilage/co-storage | drying batches, capacity | `storageIntakeRuleReadout` | drying fuel/fee | `src/farmbench/engine/drying.ts#dryGrainLot` | source-verified |
| Exposed | `schedule_delivery` / `haul_load` | `src/farmbench/tools/registry/logistics.ts:1298` / `946` | books delivery, checks truck payload/axle, moves grain | elevator lot | haul completion | delivery booking, trailer cleanout | load gate data | freight/handling | `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder` | source-verified |
| Exposed | `settle_elevator` | `logistics.ts:1406` | engine price, ignores caller basis/premium | cash/receivable | - | ticket state | `ignoredArgs` | crop sales / cash | `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement` | source-verified |
| Exposed | `sell_spot` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:128`, order 22, phase **E only** | gate chain + engine quote | inventory decrement, cash/receivable | - | lot, market, ledger | refusal code + `enablingTool` | crop sales / cash | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Exposed | `sell_product` | `src/farmbench/tools/registry/markets.ts:912` | livestock-product and processed-good settlement | inventory decrement, cash | - | herd/lot | alias normalization, ignored prices | livestock sales / cash | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified |
| Reachable | opening flock | `H-001` layer herd exists at opening, so livestock domain is active and `sell_product` is admitted | - | - | daily livestock tick | herd state | herd observation | egg revenue | `src/farmbench/engine/scenario.ts#buildStartingState` | source-verified |
| Effective | sale gates | lien -> quality/moisture/grade -> storage pest -> contract review -> buyer standing -> food-safety hold -> engine price | - | - | - | one gate chain per outlet | specific code + enabling tool | settled cents | `src/farmbench/engine/lender.ts#lienSaleStatusForLot`; `src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate`; `src/farmbench/engine/drying.ts#effectiveGradeForLot` | source-verified |
| Effective | caller prices rejected | `IGNORED_SALE_PRICE_ARGS` filtered from provider schemas; handlers refuse/echo | - | - | - | - | `CALLER_PRICING_IGNORED` or `ignoredArgs` | engine price only | `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` | source-verified |
| Settled | NAV | `computeNav` values inventory, growing crops, receivable, cash, debt, structures, machinery, livestock | - | - | Night close | terminal basis rule | `finance.navCents` | holding/forced marks | `src/farmbench/engine/scoring.ts#computeNav` | source-verified |
| Repeatable | rejection recovery | every refusal names an enabling tool or a redirect | - | - | - | - | `enablingTool`, `redirect` | - | `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` | source-verified |
| **Blocked** | hand-harvest crops | pumpkin needs 3 crew; cut flowers 4 | - | - | - | - | - | - | `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` | source-verified |

## Full trace

1. **Plant.** `plant_field` builds a planting order (seed requirement carried into dispatch). The scheduler consumes matching seed and posts its expense once when a queued order first binds; a seed shortage leaves the order queued and reports `order_input` as the recovery action. A solo owner is bound as operator by `bindRunnableCropWorkOrder`, subject to the stage-3 gates. On completion `applyPlantCompletion` creates the stand and folds planting date/fitness into yield potential.
2. **Grow.** The agronomy tick advances GDD, water/nutrient stress, pests and daily quality. The owner does not need to act every day; the work orders (spray/fertilize/irrigate) are the interventions.
3. **Harvest.** `harvest_field` books a harvest order. On completion `harvestToInventory` is the single lot-mint choke point: it refuses cover crops and crops with no sale price, applies header-mismatch loss, dockage, bruise/sprout/programme identity, and stamps moisture/grade. For `corn_early` the lot keeps its own product id while the market maps it to `corn` for pricing (`sell_spot` line 267).
4. **Store/dry.** A wet lot must be dried (`manage_storage dry_batch`) or the elevator rejects/discounts it. Drying conserves dry matter, is capped per window, posts fuel/fee once per batch, and resets the wet clock. Bin entry also carries the confined-space personnel gate (`binEntryAllowed`), which is separate from lot intake.
5. **Deliver/sell.** `schedule_delivery` books the elevator slot; `haul_load` checks the truck's payload/axle and moves grain; `settle_elevator` prices at the engine's realized price and ignores caller basis/premium. Alternatively `sell_spot` (evening only) runs its own gate chain: elevator standing, lien lock (`SALE_REQUIRES_LIEN_RELEASE`), caller-pricing refusal, engine quote, quality/moisture refusal with disposal, buyer standing, and a receivable/cash posting. `sell_direct` and specialty channels reuse the same shared lot gates.
6. **Eggs.** The opening layer flock produces eggs through the daily livestock tick; `manage_livestock collect` mints the product lot, and `sell_product` settles it at the catalog price with herd-welfare pricing. Withdrawal, quarantine, standstill and food-safety holds block the sale; the observation names the blocking treatment and days remaining, while the sale gate remains the authority.
7. **Cash/receivable, inventory and NAV.** Sales reduce the lot and post cash or a receivable; NAV is the sum of cash, receivable, inventory value, growing crop value, livestock, machinery, structures, land, minus debt and obligations, on the holding basis for a completed run and the forced basis for a failed one. The terminal-basis rule is shared by snapshots, the dispatcher and scoring (`bankruptcyReason` is the single terminal authority).
8. **Rejection recovery.** Every refusal read (`SALE_REQUIRES_LIEN_RELEASE`, `STORAGE_PEST_CONTAMINATED`, `CROP_QUALITY_REFUSED`, `WET_HOLDING_RISK`, `CONTRACT_REVIEW_REQUIRED`, `INSUFFICIENT_INVENTORY`, `UNKNOWN_LOT`, ...) returns a code plus either an enabling tool or a redirect. The crop redirect is explicit: raw crop lots sent to `sell_product` are told to use `sell_spot`/`settle_elevator` (bushel) or `sell_spot`/`sell_direct` (weight/root).
9. **Solo-specific gap.** Pumpkin and the flower crops advertise multi-person hand harvest. The booking is a soft QUEUED hint; only the flower completion prices the hand labour. A solo owner can therefore harvest pumpkin by activating the order manually and never pays the 12,000c/ac hand cost (F-04). Cut flowers still require a 4-person crew hint but can be activated solo and *do* pay cut labour at completion.

## Defects and notes

- **F-01 (High, economic):** the only committed no-hire year is unprofitable on all seeds - no evidence that this production/sale loop clears its costs.
- **F-02 (High):** that artifact records zero harvested crop lots, so it cannot evidence a completed harvest-sale cycle.
- **F-04 (High):** pumpkin hand-harvest cost/hours unenforced.
- **Positive:** engine-derived pricing, lien/quality/food-safety gates, lot identity and NAV settlement are single-sourced and caller prices are refused or echoed.

## Residual risk

- No lot was harvested or sold. Moisture docks, elevator acceptance and NAV effects are source-verified from the handlers and helpers, not observed.
- The opening layer flock's egg economics were not quantified; the chicken-farmer v6 audit covers that enterprise in depth.
