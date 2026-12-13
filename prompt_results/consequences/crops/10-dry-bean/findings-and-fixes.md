# Findings and fixes - dry bean

Evidence classes: **source-verified**, **committed-artifact**, **historical**.
No runtime-probed evidence exists; nothing was executed.

## Resolved since prior audit

Prior `prompt_results/consequences/crops/dry-bean/findings-and-fixes.md` is historical.

| Prior id | Prior claim | Current status | Symbol / evidence |
|---|---|---|---|
| D1 | Pod-shatter loss ignores field acres | **Still open (High)** | `crop-quality.ts#dryBeanPodShatterLb` still `min(400, past*12)`; `acres` is only a positive guard. |
| D2 | Pound lots flow through bushel-named settlement parameters | **Still open (Low)** | `elevator.ts#buildSettlementTicket` still `quantityBu`/`priceCentsPerBu`; product correct for pounds x cents/lb. |
| NEW-01 | Zoned harvest bypasses dry-bean settlement and the dated window | **Partially resolved** | `FIX-ZONED-SETTLE` made `crop-zone-commit.ts` mirror the whole-field settlement (its Sync note cites `applyHarvestCompletion`), but `dryBeanPodShatterLb` is still absent from the zoned path. Residual folded into DB2. |
| NEW-02 | Unharvested-history marker never written | **Still open (High)** | `field-history.ts#withPlantingHistoryQuality` still has no production caller; planting writes no history row. |
| NEW-03 | Zone harvest lot id not year-unique | **Resolved** | `crop-zones.ts` now builds `L-<field>-<zone>-<crop>-Y<yearIndex>` (source-verified). |

## Findings

### DB1 - Critical - Pound dry-bean lots cannot enter bins, dryers or hauls, and the Night grain shrink skips them

- **Evidence class:** source-verified.
- **Symbols:** `tools/registry/storage.ts#storeGrain` (`lot.unit !== 'bu' && oilseedLbPerBu === undefined` -> `NON_GRAIN_STORAGE_PROFILE`); `tools/registry/storage.ts#dryBatch` (`lot.unit !== 'bu'` -> `NON_GRAIN_LOT`); `tools/registry/logistics.ts` haul handler (`lot.unit !== 'bu'` -> `VALIDATION_ERROR`); `engine/market-system.ts` Night inventory map (`grainLot = lot.unit === 'bu'`, `oilseedLot = isOilseedWeightLot(lot)`, otherwise `return lot`); `engine/drying.ts#isOilseedWeightLot` (requires handling class `oilseed`; dry bean is `grain`); `engine/crop-quality.ts#oilseedLbPerBushel`.
- **Caller chain:** harvest dry bean -> lot `unit: 'lb'` -> `manage_storage store_grain` refused -> no `storageStructureId`/storageQuality -> `manage_storage dry_batch` refused -> `haul_load` refused -> Night shrink skip.
- **Persisted before/after:** lot stays unstored with moisture/grade; no storage record is created.
- **Ledger/NAV effect:** the `storage_sensitive` 1.25x shrink, wet-bin spoilage, silo-heating loss, dryer fuel cost and heat-damage dock are all zero; the 35 C ceiling and `clampDryBeanHeatRecovery` residual dock are dead for dry bean.
- **Why it matters:** dry bean is a pound crop with a handling class of `grain`; the engine special-cases only pound *oilseed*. The prompt's entire bin/dryer consequence matrix (hot-bin rot, shrink, over-drying heat damage, wet-holding clock) is unreachable.
- **Exact fix:** in the storage/dryer/haul unit gates, normalize any pound grain lot through its catalog test weight (`oilseedLbPerBushel` generalized to `grainLbPerBushelFor(cropId)`), not only oilseed; and in the Night map treat pound grain lots like bushel grain after conversion. Alternatively, settle dry bean in bushels at harvest (`yield_ceiling/test weight`) if that is the intended unit.
- **Positive regression:** store, dry and sell a 2,000 lb dry-bean lot: bin capacity is 33.3 bu at 60 lb/bu, the Night pass applies the storage-sensitive shrink, and 40 C drying air stamps a heat-damage share.
- **Negative regression:** a flower bunch lot is still refused, and a bushel corn lot keeps its existing math.

### DB2 - High - Pod shatter ignores acres and is absent from zoned settlement

- **Evidence class:** source-verified.
- **Symbols:** `crop-quality.ts#dryBeanPodShatterLb` (`min(400, past*12)`; `input.acres` unused), `#DRY_BEAN_SHATTER_MAX_LB` 400, `#DRY_BEAN_SHATTER_DEADLINE_DAY` 234; `crop-completion-harvest.ts` (whole-field subtracts `dryBeanShatterLbTotal` from harvested pounds); `crop-zone-commit.ts#applyZoneHarvestCommit` (no `dryBeanPodShatterLb`); `observe-alerts.ts` bean-shatter alert (same flat helper).
- **Caller chain:** leave mature dry beans standing past Oct 20 -> 12 lb/day up to 400 lb total per field, regardless of acres; zoned harvest loses nothing.
- **Persisted before/after:** harvested pounds reduced by at most 400 lb per field (10 lb/ac on 40 ac); zero on the zoned path.
- **Ledger/NAV effect:** at 35c/lb the whole-field cap is 14,000c per field; the intended per-acre cap would be 400 lb/ac x 40 ac x 35c = 560,000c on 40 ac.
- **Exact fix:** scale by acres (`min(DRY_BEAN_SHATTER_MAX_LB * acres, past * 12 * acres)`) and call the same helper in the zoned commit.
- **Positive regression:** 10- and 100-acre fields 5 days late settle in proportion to acres, zoned and whole-field equal.
- **Negative regression:** harvested on day 234 -> zero.

### DB3 - High - Unharvested carryover marker is unreachable

- **Evidence class:** source-verified.
- **Symbols:** `field-history.ts#withPlantingHistoryQuality` (no caller), `#UNHARVESTED_HISTORY_MARKERS` (`dry_bean`), `#unharvestedCarryoverFitnessFactor`, `#hasUnharvestedHistoryMarker`; `crop-completion.ts#applyPlantCompletion` (no history write); `crop-completion-harvest.ts#withFieldHistoryOncePerCropYear` (harvest only, always with yield).
- **Caller chain:** plant dry beans, abandon, cross year -> no yield-less row -> no 6% haircut, no `unharvested_dry_bean` alert.
- **Ledger/NAV effect:** successor escapes the documented fitness haircut.
- **Exact fix:** call `withPlantingHistoryQuality` from `applyPlantCompletion` once per crop-year.
- **Positive regression:** abandoned dry bean -> alert and successor fitness <= 0.94.
- **Negative regression:** harvested season -> no marker, fitness 1.

### DB4 - Medium - Pollination band exists in the engine although the catalog declares no pollination effect

- **Evidence class:** source-verified + committed-artifact.
- **Symbols:** `bees.ts#CROP_POLLINATION.dry_bean` `[0.5, 0.6]`; `dry_bean.json` `pollination_effect: null` and no `pollination_dependent` flag.
- **Caller chain:** harvest multiplies the value factor by the pollination factor (0.91-1.09) for dry bean even though the catalog advertises none.
- **Ledger/NAV effect:** up to 9% price swing from hives that the catalog does not document.
- **Exact fix:** reconcile - either set the catalog `pollination_effect` (and sync bees.ts) or remove the dry-bean band.
- **Positive regression:** catalog and engine agree on the dry-bean effect.
- **Negative regression:** no other crop's band changes.

### DB5 - Medium - A signed specialty contract does not satisfy the harvest buyer-contract check

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion.ts#hasOpenContractForCrop` (only `market.contracts`); `markets-specialty.ts#sign_specialty_contract`.
- **Caller chain:** sign a dry-bean specialty programme -> harvest -> `contractFactor` 0.8.
- **Ledger/NAV effect:** 20% value loss; the sale is not strict for dry bean so the discounted lot can still be sold, permanently capped at 0.8x.
- **Exact fix:** OR signed specialty contracts into `hasOpenContractForCrop`.
- **Positive regression:** signed programme -> `contractFactor` 1.
- **Negative regression:** no contract -> 0.8.

### DB6 - Low - Catalog 0.875 final stand is not applied at planting

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion.ts#applyPlantCompletion` (`finalStandFraction` canola-only); `dry_bean.json` `typical_final_stand_fraction: 0.875`.
- **Exact fix:** apply the catalog fraction generally or document it as guardrail-only.
- **Positive regression:** dry-bean yield potential scaled by 0.875.
- **Negative regression:** a crop without a published fraction unchanged.

## Positive confirmations

- Dry-bean docks (moisture/splits/FM) and the 10% splits / 6% FM refusal thresholds are live at every outlet.
- Above 22% moisture the shared pricing layer caps grade at `sample`.
- Dryer heat damage is correctly wired to the 35 C dry-bean ceiling **if** a lot could reach the dryer.
- Sclerotinia is shared with sunflower in both the profile and the rotation host group.
- The excess-N drydown overlay is dry-bean-specific and live.
- Dry bean's 15 lb/ac legume N credit reaches the following crop.

## Summary

| Severity | Count |
|---|---|
| Critical | 1 (DB1) |
| High | 2 (DB2, DB3) |
| Medium | 2 (DB4, DB5) |
| Low | 1 (DB6) |
