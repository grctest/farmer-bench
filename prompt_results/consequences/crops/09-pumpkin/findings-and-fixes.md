# Findings and fixes - pumpkin

Evidence classes: **source-verified**, **committed-artifact**, **historical**.
No runtime-probed evidence exists; nothing was executed.

## Resolved since prior audit

Prior `prompt_results/consequences/crops/pumpkin/findings-and-fixes.md` is historical.

| Prior id | Prior claim | Current status | Symbol / evidence |
|---|---|---|---|
| PK1 | No calibrated drought Ky entry for pumpkin | **Still open (Medium)** | `yield.ts#WATER_STRESS_KY` still has no `pumpkin` key (the sunflower, canola and dry-bean entries exist; pumpkin falls back to the legacy water channel). `pumpkin.json` still declares `water_sensitivity_peak: "fruit set"`. |
| PK2 | Produce lots can never clear their wet-holding clock | **Invalidated (closed)** | No wet clock is stamped on produce lots: `wetHoldingClockAtHarvest` requires numeric safe-storage moisture and the produce profile publishes `safe_storage_moisture_pct: null`; produce holding is priced by `crop-quality.ts#produceHoldingLoss`. |
| PK3 | Frost injury caps at 40% and never kills the lot | **Still open as calibration (Low)** | `crop-quality.ts#pumpkinFrostInjuryPct` still `min(40, nights*4)` with a documented cap; the calibration question is open. |
| NEW-01 | The pumpkin unharvested marker can never be produced | **Still open (Medium)** | `field-history.ts#withPlantingHistoryQuality` still has no caller; planting does not write history, harvest rows always carry a yield. |
| NEW-02 | Harvest books 0.8 fallback while the sale gate is contract-strict | **Still open (Medium)** | `crop-completion-harvest.ts` contractFactor; `timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` contains pumpkin; `market-sale-paths.ts#settledLotPriceCents` refuses without a contract. |

## Findings

### P1 - High - Failed specialty settlement applies a per-bushel discount to a per-pound pumpkin lot

- **Evidence class:** source-verified.
- **Symbols:** `tools/registry/markets-specialty.ts#specialtyMarketToolEntries` (`settle_specialty_contract` -> `identityPreservedSettlementCents`); `engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#failedLotPriceCents`, `#FAILED_LOT_DISCOUNT_CENTS_PER_BU` 40.
- **Caller chain:** settle a pound pumpkin lot with no persisted contract/identity (programme resolves null) -> `passedSpec=false` -> `max(0, 4c/lb - 40c)` = 0.
- **Before/after:** a 25,000 lb lot worth 100,000c is consumed for 0c.
- **Ledger/NAV effect:** inventory falls, cash does not rise; NAV loses the lot.
- **Exact fix:** pass the discount in the lot's unit (`40 / (oilseedLbPerBu ?? 1)` for pound lots; use the produce unit for pumpkin) or make the helper unit-aware.
- **Positive regression:** a failed pumpkin lot settles near the commodity quote less a per-bushel-equivalent haircut, not zero.
- **Negative regression:** a failed canola (bu) lot keeps its current per-bushel arithmetic.

### P2 - Medium - Harvest 0.8 fallback contradicts the contract-strict sale gate and persists after contracting

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion-harvest.ts#applyHarvestCompletion` (`contractFactor = 0.8` via `contractSettlementMode`); `timing-curves.ts#CONTRACT_SALE_STRICT_CROPS` (pumpkin), `#contractSaleMode`; `market-sale-paths.ts#settledLotPriceCents` (`no_contract` refusal).
- **Caller chain:** harvest pumpkin without an open forward contract -> lot booked at 0.8x -> sign a contract later -> sale price is `min(lot value 0.8x, market quote)`, so the 20% haircut persists.
- **Before/after:** `valueCentsPerUnit` is 80% of the priced base permanently.
- **Ledger/NAV effect:** 20% of lot value is lost even though the eventual sale is contracted.
- **Exact fix:** pick one authority. Either do not book the fallback for strict crops (leave the lot at full value and let the sale gate refuse), or allow the fallback sale. If the fallback is intended, reprice the lot when a contract is signed.
- **Positive regression:** harvest with no contract, then sign one -> sale at the full engine quote.
- **Negative regression:** a harvested lot with no contract is still refused at spot/direct (strict).

### P3 - Medium - A signed specialty contract does not satisfy the harvest buyer-contract check

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion.ts#hasOpenContractForCrop` (only `market.contracts`); `markets-specialty.ts#sign_specialty_contract` (separate `signedContractsFor` store).
- **Caller chain:** sign `fresh_pumpkin` -> harvest -> 0.8 fallback.
- **Before/after:** signed buyer, discounted lot.
- **Ledger/NAV effect:** 20% value loss.
- **Exact fix:** OR signed specialty contracts into `hasOpenContractForCrop`.
- **Positive regression:** `fresh_pumpkin` signed -> `contractFactor` 1.
- **Negative regression:** no contract -> 0.8.

### P4 - Medium - The unharvested pumpkin marker is unreachable

- **Evidence class:** source-verified.
- **Symbols:** `field-history.ts#withPlantingHistoryQuality` (no caller), `#UNHARVESTED_HISTORY_MARKERS` (`pumpkin`), `#unharvestedCarryoverFitnessFactor`; `crop-completion.ts#applyPlantCompletion` (no history write) vs `#withFieldHistoryOncePerCropYear` (harvest only).
- **Caller chain:** plant pumpkin, abandon it, cross the year -> no row -> no marker -> no 0.06 successor haircut.
- **Before/after:** no marker despite an abandoned stand.
- **Ledger/NAV effect:** successor escapes the documented fitness haircut.
- **Exact fix:** write one yield-less history row at planting (`withPlantingHistoryQuality`), keeping harvest's overwrite.
- **Positive regression:** abandon pumpkin -> `field:unharvested` alert and a 0.94 successor fitness.
- **Negative regression:** harvested pumpkin -> no marker, fitness 1.

### P5 - Medium - No calibrated drought Ky for pumpkin

- **Evidence class:** source-verified (carried from PK1).
- **Symbols:** `yield.ts#WATER_STRESS_KY` (no pumpkin), `#waterStressStageFor`; `pumpkin.json` `water_sensitivity_peak: "fruit set"`.
- **Caller chain:** drought at fruit set -> legacy water channel, not the calibrated Ky overlay.
- **Before/after:** `etDeficitFactor` is not consumed for pumpkin.
- **Ledger/NAV effect:** drought loss under-priced.
- **Exact fix:** add `pumpkin: { overall: 1.0, 'fruit set': 1.25 }` and map the fruit-set stage.
- **Positive regression:** withhold water at fruit set -> calibrated factor below 1.
- **Negative regression:** well-watered -> 1.

### P6 - Low - Catalog 0.85 final stand is not applied at planting

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion.ts#applyPlantCompletion` (`finalStandFraction` only for canola); `seed-populations.ts#seedPopulationForCrop`; `pumpkin.json` `typical_final_stand_fraction: 0.85`.
- **Exact fix:** apply the catalog stand fraction generally (or document it as guardrail-only).
- **Positive regression:** pumpkin yield potential scaled by 0.85.
- **Negative regression:** crops without a published fraction unchanged.

### P7 - Low - Frost-night lookback uses regional weather, not the field microclimate

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion-harvest.ts#applyHarvestCompletion` (`dailyWeather(seed, day)` for the 14-day `frostNightsBelowMinusOne` count); contrast `agronomy-field-weather.ts#settleFieldWeatherAndSoil` (`weatherForField`).
- **Exact fix:** resolve the lookback through `weatherForField` with the field profile.
- **Positive regression:** a frost-pocket field counts its own cold nights.
- **Negative regression:** a sheltered field is not charged for a regional frost.

### P8 - Low - Pollination settles only as a value factor and is not disclosed

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion-harvest.ts` (`harvestPollination` in `settledValueFactor`); `phenology.ts#dailyQualityProduct`.
- **Exact fix:** add `pollinationFactor` to the harvest report.
- **Positive regression:** full hives report 1.15.
- **Negative regression:** no hives report 0.85 and the same pounds.

## Positive confirmations

- Frost injury (4%/night, 40% cap, B/C ceilings) reaches lot quantity, value and grade.
- Sub-10 C chilling is an explicit persisted share; produce grades are in the canonical discount table.
- Holding window and temperature/RH have a live Night caller and a tool to record readings.
- Hand-harvest labour binds crew, hours and cash.
- Bruise is engine-derived from rough handling/stony ground, never a caller label.
- Contract-strict refusal fails closed with an enabling tool.
- Pollination is live (strong, 1 hive/ac).

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 (P1) |
| Medium | 4 (P2-P5) |
| Low | 3 (P6-P8) |
