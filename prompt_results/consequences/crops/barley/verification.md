# Verification — barley

## Evidence identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for rotation/Fusarium and year-boundary), `realism_v1` for zone/weather seams. Repeat seeds `2`/`3` were not run.

Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, full checks, dispatcher probe or live provider ran in this audit. No probe was authorized.

Evidence classes: **source-verified** (read from current source), **committed-artifact** (catalog/lat/README data), **historical** (prior prompt_results, used only as leads), **runtime-probed** (none).

## Source-derived checks

1. **Catalog identity [committed-artifact].** `src/farmbench/catalog/data/crops/barley.json`: GDD 1,100 °C-days at base 4 / upper 28; plant Mar 20–Apr 25, optimum Mar 25–Apr 10; harvest Jul 5–Aug 10; 95 bu/ac; 450 ¢/bu `feed_bid_reference`; 90 lb/ac seed; 0.85 final stand; N reference 80 lb/ac; flags `stubble_crop,storage_sensitive,straw_yielding`. `src/farmbench/catalog/data/grain-handling.json:94-114`: grain, 48 lb/bu, ideal 12.5–13%, safe 12–13%, drying gate 13.5%, severe 15%, 43 °C drying-air note. `barley` is in `SPECIALTY_CROP_IDS` (`catalog/crops.ts:219-229`) and `STORAGE_SENSITIVE_CROP_IDS` (`:256-267`).
2. **Zones are unconditional [source-verified].** `src/farmbench/engine/scenario.ts#buildStartingState:731` calls `buildOpeningStripZonesForField` for the opening field and `#attachRealismZonesToField:414-435` attaches `zones`, `gridRef` and zone soils. Comment at `:480-482`: "Realism zones are unconditional." `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS:82-86` is 1 m, zones and grid on.
3. **Zoned handlers are the live path [source-verified].** `createPlantingWorkOrder:828-839` routes any field with zones to `createZonedPlantingWorkOrder:1800`; `createZonedHarvestWorkOrder:675` does the same for harvest; `scheduler/index.ts:2644-2706` skips whole-field `applyCropWorkOrderCompletion` when a D/E order on a zoned field completes (`!(deGated && deZoned)`), and fans out per zone when the order carries no zones. `ZONE_DE_OPS` includes plant, fertilize, spray, harvest, irrigate_run, terminate_cover (`crop-zone-commit.ts:123-130`).
4. **Malting chain location [source-verified].** `applyFertilizerWorkOrder:618-659` is the only writer of `field.proteinInputs`; `applyHarvestCompletion:978-1008` is the only harvest caller of `maltingBarleyQuality`; `resolvedSeedGerminationPct:381-399` supplies harvest germination from the seed lot; `harvestToInventory` stamps `germinationPct`/`donRiskPct`/`fusariumRejected` (`harvest.ts:881-951`, `crop-completion-harvest.ts:1420,1438-1439`). `settleZonedHarvest` (`crop-zone-commit.ts:307-685`) and `harvestZone` (`crop-zones.ts:1229`, lot and report at `:1392-1424`) contain none of these (grep of the whole file for `malting`, `protein`, `germination` returns no match).
5. **Protein arithmetic [source-verified].** `barleyProteinPctFromNitrogen` = `clamp(9.5 + (effectiveN − 60) × 0.022, 7, 16)` with top-dress ×1.6 and side-dress ×1.2 (`crop-nutrients.ts:129-147`). Band 9–12.5 means effective N 37.27–196.36 lb/ac. With soil supply 20, the pre-plant rate band is 17.3–176.4 lb/ac; the 12.5% ceiling costs 176.4 × 55 = 9,702 ¢/ac at the 55 ¢/lb catalog N price.
6. **Malting claim [source-verified].** `maltingBarleyQuality:1930-1979` rejects on Fusarium/DON ≥ 50, protein outside 9–12.5, moisture > 13.5 or germination < 95; accepts only with cumulative quality ≥ 0.75. `maltingContractClaimStatus:456-495` requires protein, moisture and germination; `settle_specialty_contract:1430-1453` refuses without a report protein; `:1476-1480` requires `lot.grade === 'malting'`, quality ≥ 0.75 and identity gates.
7. **Grade table [source-verified].** `GRADE_DISCOUNTS` (`grade-discounts.ts:15-67`): malting 0, US No. 1 0, US No. 2 0.02, US No. 3 0.05, feed 0.12, sample 0.15, heat_damaged 0.3. `worstGrade:93-107` picks the largest discount. `settledLotPriceCents:476-718` caps the caller grade with persisted DON/germination/bruise/moisture and the crop refusal matrix.
8. **Moisture dock [source-verified].** `BARLEY_MOISTURE_DOCK_ROWS` (`crop-quality.ts:2220-2225`) is 8 ¢/bu above 13.5% and 18 ¢/bu above 15%; consumed in `settledLotPriceCents:665-680`. Elevator shrink for barley is null in the catalog, so `elevatorScaleShrink` resolves to zero shrink points; drying fee defaults to 8 ¢/bu/point when the profile rate is null (`logistics.ts:464-467`).
9. **Elevator malting bypass [source-verified].** `logistics.ts:1826-1865`: condition on `lot.grade`; `specsMet` from the frozen report; then `price = maltingRevenue / paidQuantity`. No contract check; no `effectiveGrade` check. `sellSpotLot` is called with `priceIsStateDerived=true` (`:1923-1939`), so the price is admitted. Persisted guard `elevatorSettlementTicketId`/`settlements[]` (`elevator.ts:1215-1255`, `logistics.ts:1435-1465`) is once-only.
10. **Storage physics [source-verified].** `grainNightShrinkLoss:726-757` (integer bushels, `storage_sensitive` ×1.25 at `drying.ts:618,750-756`); `binMixingSpoilageShare:1217-1223` capped 0.25; `binSpoilageLossBu:1245-1262` capped at quantity; `siloHeatingRisk:1039-1062` needs moisture > 20, temp > 20, hours > 24 (grain); `mycotoxinRiskIndex:1330-1374` uses 14% / 10 °C thresholds, clamps 0–100, and folds field DON through `donAdjustedMycotoxinRisk`; `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50`.
11. **Germination decay reachability [source-verified].** `advanceStoredCropQuality:1522-1543` returns for `malting`/`feed` before `:1557-1567`; the only other decay consumer is `cropQualityRefusal:2374-2394`, whose `holdingDays` input has no caller (`market-sale-paths.ts:203-231`). `dryGrainLot` and aeration do not touch `germinationPct` (grep of `drying.ts`/`storage-logistics.ts`).
12. **Rotation inoculum [source-verified].** `crop-zones.ts:1940-1945` uses same-crop history only; `ROTATION_PATHOGEN_HOST_GROUPS.barley = 'sorghum_small_grain'` (`crop-quality.ts:1652-1663`) is consumed by `rotationPathogenPressure:1722-1749` inside `refinedRotationQualityFactor:643-678` and `grid-tick.ts:982`, not by infection pressure.
13. **Persistence [source-verified].** `advancePhase` (`clock.ts:100-131`) rolls year/day with no state clear. `withFieldHistory:40-45` keeps four seasons. `applyHarvestFieldChanges:404-473` removes only `cropStand`. `UNHARVESTED_HISTORY_MARKERS:689-693` has no barley. `proteinInputs` has no clear (grep).
14. **Posting keys [source-verified].** `dryerBatchOnceKey:93-102`; `elevatorSettlementTicketId:1215-1235` + `persistElevatorSettlement:1237-1255`; haul receipt id and `hasHaulReceipt` (`crop-haul.ts`); `strawIncomeOnceKey` (`market-sale-paths.ts:249-257`); `consumeInventoryQuantity:873-917`.
15. **Co-op channel mismatch [source-verified + committed-artifact].** `markets.json:43-61` excludes barley; `deliver_to_coop` (`community.ts:511-691`) accepts any bushel lot and pays `price_premium_pct` 2%.

## Arithmetic (source-derived, not realized)

- Gross at ceiling: 95 × 450 = 42,750 ¢/ac.
- Malting contract: 95 × (450 + 150) = 57,000 ¢/ac; premium 14,250 ¢/ac.
- Failed malting spec: 95 × (450 − 40) = 38,950 ¢/ac.
- Feed grade: 95 × 450 × 0.88 = 37,620 ¢/ac.
- Sample grade: 95 × 450 × 0.85 = 36,338 ¢/ac (rounded).
- Moisture dock at 16%: 18 × 95 = 1,710 ¢/ac.
- Elevator drying fee 18%→13.5%: 4.5 points × 95 × 8 = 3,420 ¢/ac.
- Seed: 90 × 50 = 4,500 ¢/ac.
- N to the 12.5% ceiling from 20 lb/ac soil supply: 176.36 lb/ac × 55 = 9,700 ¢/ac.

## Authorized probe evidence

None. No probe was authorized, so no dispatcher call, state hash or file hash from a run is claimed.

## Replay and year-boundary assertions (to run when authorized)

- Plant barley on the standard opening, fertilise split N, harvest: assert `lot.harvestReport.proteinPct` defined, grade ladder reaches `malting` when protein 9–12.5, moisture ≤ 13 and DON < 50, and `settle_specialty_contract` on a signed `malting_barley` contract posts the premium once.
- Feed lot with an in-spec frozen report at `settle_elevator`: assert no 150 ¢/bu uplift above the effective-grade quote.
- Wet lot (16% moisture) + 60 days storage: assert persisted germination ≤ 86 and sale grade `feed`; dry lot keeps > 95.
- Barley after winter wheat with skipped heading fungicide: assert `donRiskPct` exceeds the clean-rotation control.
- Day 365 diff: no reset of `zone.cropStand`, `fieldHistory`, `storageQuality`, lot grade/DON/germination, `proteinInputs`, ledger balances or NAV. The current defect is the opposite: stale `proteinInputs` is *carried* when it should be cleared.
- Unharvested barley across day 365: assert the stand persists, replant is blocked, and (currently) `unharvestedHistoryMarkers` is empty; after the F9 fix it must contain the barley marker.
- Second season: plant barley again after a harvested first season and run to day 730; assert no duplicate lot ids, no invariant throw, and one harvest summary per field/crop-year.

## Explicit non-re-probed statements

- No dispatcher success, tool result code or state hash is asserted as executed.
- No economic figure is a realized outcome; all are catalog inputs or source arithmetic.
- Seeds 2/3, the 730-day horizon and `realism_v1` weather seams were not executed.
- The prior `prompt_results` gate verdicts were read only as historical leads and are superseded where they assumed the whole-field path.
