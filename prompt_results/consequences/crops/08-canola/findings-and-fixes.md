# Findings and fixes - canola

Evidence classes: **source-verified**, **committed-artifact**, **historical**.
No runtime-probed evidence exists; nothing was executed.

## Resolved since prior audit

Prior `prompt_results/consequences/crops/canola/findings-and-fixes.md` is historical.

| Prior id | Prior claim | Current status | Implementing symbol / evidence |
|---|---|---|---|
| C1 | Two independent pod-shatter curves compose on canola harvest | **Still open** | `crop-completion-harvest.ts` applies `shatterLossFactor` to canola (only soybean excepted) and multiplies `(1 - canolaShatter/100)` from `crop-quality.ts#canolaShatterPct`; no pinned product test was found. |
| C2 | Tiny-seed stand fraction is catalog-only | **Invalidated (closed)** | `seed-populations.ts#seedPopulationForCrop` reads `typical_final_stand_fraction`; `crop-completion.ts#applyPlantCompletion` applies canola's 0.65 to yield and publishes 393,250 as the replant target. |

## Findings

### K1 - Medium - A signed specialty contract does not satisfy the harvest buyer-contract check

- **Evidence class:** source-verified.
- **Symbols:** `engine/crop-completion.ts#hasOpenContractForCrop` (reads only `state.market.contracts`); `tools/registry/markets-specialty.ts#sign_specialty_contract` (writes `signedContractsFor(state).contracts`); `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` (canola), `#contractSettlementMode`.
- **Caller chain:** sign `canola_oil` -> plant/harvest -> `applyHarvestCompletion` -> no open forward contract -> `contractFactor = 0.8`.
- **Before/after:** a signed IP canola lot is minted at 0.8x the priced base.
- **Ledger/NAV effect:** ~20% of lot value lost at harvest; the specialty premium is later computed off the discounted quote.
- **Exact fix:** OR signed specialty contracts for the crop into `hasOpenContractForCrop` (or pass `hasCommittedBuyer` from the harvest caller).
- **Positive regression:** sign `canola_oil`, harvest, assert `contractSettlementMode: 'contract'`, `contractFactor: 1`.
- **Negative regression:** no contract still yields 0.8 with the recorded reason.

### K2 - Medium - Oilseed storage risk thresholds ignore the 8-10% catalog safe band

- **Evidence class:** source-verified.
- **Symbols:** `engine/drying.ts#mycotoxinRiskIndex` (wetness above 14%), `#mycotoxinCoefficientForProfile`; `engine/storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS` (15%/15 C/12 h); `catalog/data/grain-handling.json` canola `safe_storage_moisture_pct 8-10`.
- **Caller chain:** store a 12% canola lot warm -> Night shrink/grade aging only; no heating, zero mycotoxin index.
- **Before/after:** a lot above its safe band persists with no mould/heat consequence.
- **Ledger/NAV effect:** under-priced loss on a `storage_sensitive` crop.
- **Exact fix:** derive the wetness baseline and oilseed heating gate from the profile's `safe_storage_moisture_pct.max`.
- **Positive regression:** 12% canola at 25 C/24 h raises a heating notice and non-zero mycotoxin index.
- **Negative regression:** 9% canola stays at zero risk.

### K3 - Medium - Generic and canola-specific shatter curves compose without a pinned product

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion-harvest.ts#applyHarvestCompletion` (`calibratedShatterFactor` and `exposureQuantityFactor`); `crop-quality.ts#canolaShatterPct`.
- **Caller chain:** delayed canola harvest -> both multipliers reduce yield.
- **Before/after:** the harvested pounds/bushels are reduced twice for the same delay.
- **Ledger/NAV effect:** over-penalises canola relative to other oilseeds by an amount not documented in the lot.
- **Exact fix:** make one curve authoritative for canola (e.g. skip the generic curve when `canolaShatterPct` is applied) or add a test that pins the intended product and document it.
- **Positive regression:** 10-day delay -> total loss equals the pinned product.
- **Negative regression:** sunflower with the same delay keeps only the generic curve.

### K4 - Low - Oilseed drying air ceiling is 60 C while the catalog handling note says 43 C

- **Evidence class:** source-verified + committed-artifact.
- **Symbols:** `engine/drying.ts#MAX_DRYING_AIR_TEMP_C` (60), `#maxDryingAirTempCForCrop` (only `dry_bean` gets 35), `#cropHeatDamageShare`; `catalog/data/grain-handling.json` sunflower/canola handling notes ("drying air max is 43 C for oilseed").
- **Caller chain:** `manage_storage dry_batch` at 50 C for canola -> no heat-damage share until 60 C.
- **Before/after:** a lot dried at 50 C keeps its grade.
- **Ledger/NAV effect:** heat damage under-priced for oilseeds.
- **Exact fix:** publish a structured `max_drying_air_temp_c` per profile (43 for oilseed, 38 confectionary) and read it in `maxDryingAirTempCForCrop`.
- **Positive regression:** 50 C canola drying applies the oilseed heat-damage share.
- **Negative regression:** 35 C canola drying applies none.

### K5 - Low - Pollination settles only as a price factor and is absent from the harvest report

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion-harvest.ts#applyHarvestCompletion` (`harvestPollination` in `settledValueFactor`); `phenology.ts#dailyQualityProduct` excludes pollination (records `pollinationPct`).
- **Caller chain:** no hives -> 0.925 value factor.
- **Before/after:** lower `valueCentsPerUnit`, no reported pollination field.
- **Ledger/NAV effect:** revenue loss with no audit trail in the lot report.
- **Exact fix:** add `pollinationFactor` to `harvestReport`.
- **Positive regression:** 1.075 with full hives is reported.
- **Negative regression:** 0.925 with zero hives and the same quantity.

## Positive confirmations

- 5.5 lb/ac -> 605,000 seeds/ac via `seedRateSeedsPerAcre`; 0.65 stand applied (`finalStandFraction`) and used for the replant floor.
- No legume N credit and no +2% rotation credit for canola (`LEGUME_N_CREDIT_LB_AC`, `LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS`, `field-history`).
- `fs25_boosted` pollination has live flowering and harvest callers.
- Crust/replant alert names a deadline and `plant_field`.
- Canola-oil feed diversion prices the failed lot per bushel correctly (unit bu).

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 (K1, K2, K3) |
| Low | 2 (K4, K5) |
