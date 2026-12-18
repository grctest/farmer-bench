# Stage 11 — Storage: ideal conditions, rot by condition, spoilage-to-price

Result: **fully functional** (rot/price chain all source-live), with one
**High** defect carried from stage 5: the 43 °C malting drying ceiling is
documented but not enforced (BAR-H2). Evidence class: `source-verified`.

Best: dry 12–13%, cool, clean, aerated; prep/bait bin (fresh 180 days,
0.6 prepped / 0.45 baited / 1.0 unprepped), no lot mixed >2 moisture points.
Worst: wet/warm holding, heating above ~20% moisture and 20 °C for a day,
contagion, DON/sample grade.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `manage_storage`, `dry_batch`, `aerate`, `get_storage_status`, `planDryerBatch` readouts. |
| Reachable | pass | Bin intake is capacity/structure gated (`STORAGE_FULL`/`UNSAFE_STORAGE`); a dryer must be delivered/serviced. |
| Executed | pass | Night market system runs wet clocks, shrink, heating, pest contagion and regrading. |
| Effective | pass | Bushels and grade actually fall; the persisted lot quality drives sale price. |
| Observable | pass | `get_storage_status` publishes grain temperature (persisted or labelled provisional), holding-window risk, bin-mixing warnings. |
| Settled / durable | pass | Storage quality record persists on the lot across bin transfers and year boundary. |
| Repeatable / economical | partial | Hot drying of malting barley is not penalised (BAR-H2). |

## Complete trace

| Layer | Exact source symbol / behavior | Behavior | Evidence |
|---|---|---|---|
| Safe moisture / drying | `src/farmbench/engine/drying.ts#safeStorageMoisture` (409), `#estimateDrying` (460), `#planDryerBatch` (1095), `#MAX_DRYER_BUSHELS_PER_CALL` | 12–13% safe band; dry-matter conservation; 500 bu/h × 10 h = 5,000 bu per call cap. | source-verified |
| Aeration / mycotoxin | `drying.ts#aerationEquilibriumMoisturePct` (1191), `#mycotoxinRiskIndex` (1330), `#MYCOTOXIN_RISK_COEFFICIENT = 0.02`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD = 50` | Aerated equilibrium can only lower moisture; index ≥50 samples the lot at every outlet. | source-verified |
| Wet holding / heating | `storage-logistics.ts#advanceWetHoldingClocks` (796), `#siloHeatingRisk` (1039), `#siloHeatingRiskLots`; `drying.ts#grainNightShrinkLoss` (726), `#siloHeatingLossBu` | Wet clock counts down at harvest; heating at warm/wet grain is a one-night bushel loss at Night. | source-verified |
| Bin prep / mixing | `storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED = 0.6` (340), `#BIN_PREP_MULTIPLIER_BAITED = 0.45` (342), `#binMixingSpoilageShare` (1217), `#binSpoilageLossBu` (1245), `#storageCapacityAvailable` (762) | Prep/bait multipliers and >2-point moisture spread spread spoilage; capacity bounds intake. | source-verified |
| Night wiring | `engine/market-system.ts#createMarketSystem:528, 602–689` calls `advanceWetHoldingClocks`, `binMixingSpreadPct`, `siloHeatingRisk`, `grainNightShrinkLoss`, `failedStorageSpoilageFactor` | Night actually removes bushels and posts the shrink ledger; not a notice alone. | source-verified |
| Stored quality aging | `crop-quality.ts#advanceStoredCropQuality` (1264), `#grainGradeAfterStorageDays` (2838) — `malting` → `feed` at 180 days, → `sample` at 365 | Storage-sensitive barley ages 1.5×; grade loss reaches price. | source-verified |
| Co-storage contagion | `drying.ts#coStoredMycotoxinRisk` (1541), `#applyCoStoredRiskIndexesNight`, `#ownMycotoxinRiskIndexForCoStorage` | A warm wet mate transfers bounded risk; moving it out removes the uplift. | source-verified |
| Single persisted lot quality | `storage-logistics.ts#transferGrainLot`, `#clearCoStorageStamps`, `withAerationMetadata`; `drying.ts#dryGrainLot:828–867` | One storage-quality record; every outlet prices it via `effectiveGradeForLot` + `settledLotPriceCents`. | source-verified |
| **Drying temp ceiling** | `grain-handling.json` barley note "supplied maximum drying-air temperature is 43 C"; `drying.ts#MAX_DRYING_AIR_TEMP_C = 60` (1893), `#DRY_BEAN_MAX_DRYING_AIR_TEMP_C = 35` (1902), `#maxDryingAirTempCForCrop` (1908), `#cropHeatDamageShare` (1956) | **BAR-H2:** only dry_bean has a crop ceiling; barley at 43–60 °C takes zero heat damage and keeps malting grade. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| 12–13% moisture, prep/bait multipliers, 2-point mixing rule | `grain-handling.json`, `drying.ts`, `storage-logistics.ts` | source-verified | pass |
| Wet clock / shrink / silo heating / mixing rot run at Night | `market-system.ts:528–689` | source-verified | pass |
| Mycotoxin/DON pushes lot to sample and out of malting | `drying.ts#mycotoxinRiskIndex`, `crop-quality.ts#donAdjustedMycotoxinRisk`, `cropQualityRefusal` | source-verified | pass |
| Spoilage feeds price through `settledLotPriceCents` | `effectiveGradeForLot` + ten sale call sites | source-verified | pass |
| Documented 43 °C malting drying ceiling enforced | `maxDryingAirTempCForCrop` | source-verified | **fail — BAR-H2** |

## Findings

- **BAR-H2 (High)** — barley's documented 43 °C drying ceiling is not in the
  crop-ceiling table; hot drying is free of heat damage and quality loss.
