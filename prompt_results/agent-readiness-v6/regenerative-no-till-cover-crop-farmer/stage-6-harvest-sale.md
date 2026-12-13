# Stage 6 - Harvest and sale

Harvest completion, storage/drying, spot sale, and whether cover/amendment/rotation effects reach grade, yield, lot identity and cash exactly once. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `harvest_field` (field_work), storage tools, `sell_spot` (markets) each registered once | `field-work.ts#fieldWorkToolEntries`; `src/farmbench/tools/registry/storage.ts#storageToolEntries`; `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified | Pass |
| Reachable | Harvest is a work order that must bind qualified machine/operator resources; a proposal returns an `activate_work_order` hint instead of silently paying | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | source-verified | Pass |
| Executed | Harvest completion runs through `applyCropWorkOrderCompletion` into the harvest path that writes yields, grades and inventory lots | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `#applyCropWorkOrderCompletion` harvest branch | source-verified | Pass |
| Effective - rotation | Rotation history is written at completion and consumed at planting acceptance and in the quality path (`refinedRotationQualityFactor` in `managementQuality`, plus zoned penalty) | `src/farmbench/engine/field-history.ts#rotationAcceptance`, `#rotationPenaltyForFieldZone`; `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`; `agronomy.ts:1992`; `src/farmbench/engine/spatial/grid-tick.ts:705` | source-verified | Pass |
| Effective - cover/amendment | Companion competition and amendment uptake/water/N factors enter the same agronomy quality and nutrient settlement that feeds harvest | `agronomy.ts:1795,1797,1969,1391` | source-verified | Pass |
| Effective - grade | Harvest grade resolves from the crop state through `harvestGradeForCrop` (worst-of across quality sources, per prior changelog) | `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop`; `crop-completion-harvest.ts:1344` | source-verified | Pass |
| Lot identity | Harvested product becomes inventory lots keyed by product id; storage/drying tools keep quality identity; root storage validates curing/storability and applies decay at Night | `storage.ts#storageToolEntries`; `lat.md/tool-catalog.md#Markets and logistics` | source-verified | Pass |
| Delivery gates | Spot/elevator sales enforce the same crop-sale channel gates; raw crop lots reaching `sell_product` get a unit-aware redirect instead of `NOT_FOUND` | `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | source-verified | Pass |
| Cash exactly once | Sale settlement goes through `sellSpotLot`, which posts one balanced cash entry and consumes the sold quantity; negotiated sale reuses it with an engine mark | `src/farmbench/engine/market-sale-paths.ts#sellSpotLot` | source-verified | Pass |
| Observable | Harvest lots appear in inventory reads; plan-vs-ledger variance is exposed by `get_field_budget` (incomplete cost attribution - F22-A) | `field-work.ts:1930`; `crop-plan.ts#cropPlanLedgerVariance` | source-verified | Pass with F22-A |
| Settled / durable | Lot quantities and values persist; harvest-summary invariants keep the year recap unique, ordered and money-reconciled | `src/farmbench/engine/harvest-summary.ts#assertHarvestSummaryState` | source-verified | Pass |
| Repeatable | A second season replants on the same field with rotation memory carried in field history | `field-history.ts` | source-verified | Pass |

## Notes

- Rotation and amendment effects are consumed by settlement/quality code, not only displayed (source-verified at the cited call sites).
- Cash is posted once per sale; the harvest repair postings are the only field-stamped ledger lines, which is also the root of F22-A.
