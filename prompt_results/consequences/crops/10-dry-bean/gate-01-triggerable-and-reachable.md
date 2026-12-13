# Gate 1 - Triggerable and reachable

Verdict: **Partially functional.** Planting, frost, Sclerotinia, shatter, sale and docks are reachable; bin storage, mechanical drying, hauling and the Night grain-shrink consequence are **not reachable for a dry-bean lot**.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`; `harvest_field`; `spray_field`; `manage_storage` (`store_grain`, `dry_batch`, `aerate`); `sell_spot`; `sell_direct`; `deliver_to_coop`; `haul_load`/`schedule_delivery`/`settle_elevator` |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState`; crop tools `M/A/E`; no dry-bean-specific gate |
| Handler | `crop-completion.ts#applyPlantCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion`; `storage.ts`; `markets-tool-sell-spot.ts`; `community.ts#deliver_to_coop`; `logistics.ts` haul |
| Engine mutation | stand; lot unit `lb` with moisture/grade/splits/FM; wet clock; ledger; storageQuality only if storage accepts the lot |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler`; `market-system.ts#createMarketSystem` Night shrink; `agronomy.ts#createAgronomySystem` |
| Persisted state | `fields[].cropStand`, `inventory[]`, `ledger.postings`, `fieldHistory` |
| Observation/alert | bean-shatter alert, head-rot alert, crust alert, wet-limit notice |
| Recovery action | replant, spray, aeration (only), disposal |
| Buyer/disposal gate | `settledLotPriceCents`; `cropQualityRefusal`; `dryBeanDockCentsPerLb` |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav` |
| Source symbols | `dry_bean.json` (GDD 10/30/1100, plant May 15-Jun 20, harvest Sep 20-Oct 20, 2,000 lb/ac, 35c/lb, 105,000 seeds/ac, 0.875 stand, `storage_sensitive`, N reference 40); `crop-quality.ts#dryBeanPodShatterLb`, `#DRY_BEAN_SHATTER_DEADLINE_DAY` 234, `#dryBeanDockCentsPerLb`, `#DRY_BEAN_SEVERE_MOISTURE_PCT` 22; `drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` 35 |
| Evidence class | source-verified; committed-artifact for catalog values |

## Reachability

| Omission | Reachable | Evidence |
|---|---|---|
| Plant before May 15 / after Jun 20 | Yes; window warning; past final date 0.7 | source-verified |
| Frost at pod fill | Yes; hardiness 2 C | source-verified |
| Sclerotinia after sunflower | Yes; shared host group and profile | source-verified |
| Skip harvest past Oct 20 | Yes; shatter alert and loss | source-verified |
| Harvest above 22% | Yes; lot moisture; grade capped sample at the shared pricing layer | source-verified |
| Store in a bin | **No** for a dry-bean lot: `store_grain` refuses `lot.unit !== 'bu'` when `oilseedLbPerBushel` is undefined, and dry bean is handling class `grain` | source-verified |
| Mechanically dry | **No**: `dryBatch` refuses `lot.unit !== 'bu'` | source-verified |
| Haul to elevator | **No**: the haul handler refuses `lot.unit !== 'bu'` | source-verified |
| Elevator drying/shrink at sale | **No**: `elevatorLot` requires `lot.unit === 'bu'` or a pound oilseed; dry bean is neither | source-verified |
| Night grain shrink / silo heating on the stored lot | **No**: `market-system.ts` skips lots that are not `bu` and not oilseed-weight; the heating block is inside that map | source-verified |
| Wet-holding limit notice | Yes, if the clock was stamped at harvest; but no shrink is applied to the same lot | source-verified |
| Sell spot/direct/co-op | Spot/direct yes (pounds x cents/lb); `deliver_to_coop` no (requires bu) | source-verified |

## Why this is the central dry-bean result

Dry bean is a pound crop (`yield_ceiling.unit: lb/ac`, `base_price.unit: lb`), so
`harvestToInventory` mints `unit: 'lb'`. The engine's storage machinery is
bushel-first and treats only oilseed pounds as a special case
(`isOilseedWeightLot`), and dry bean's handling class is `grain`. The catalog's
`storage_sensitive` flag, the 35 C dryer ceiling, the wet-bin shrink and the
silo-heating gate therefore have no reachable dry-bean input.
