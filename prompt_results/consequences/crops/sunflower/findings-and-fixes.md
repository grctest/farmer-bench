# Findings and fixes — sunflower

Severity per the shared consequence contract: Critical (state corruption, harness crash, money mint, core-loop blocker), High (major missing consequence, exploitable bypass, material compliance or valuation failure), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift). All findings are **source-verified**; none is runtime-probed. No source was modified. Finding ids are stable labels (`SF-1b` was inserted beside its sibling); the severity summary at the end is the ranking.

## Resolved since prior audit

The prior sunflower report in this folder is **historical** and was consulted only after the source pass. Its findings are reconciled here against current source:

| Prior finding | Current status | Implementing symbol / evidence |
|---|---|---|
| F1 (High) Unharvested sunflower writes no carry-over marker | **Still open** | `engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (689) still lists only `pumpkin` and `dry_bean`. Now tracked as SF-6. |
| F2 (Medium) Pollination boost has no dedicated shortfall alert | **Partially resolved** | `engine/observe-alerts.ts#fieldDecisionProjection` (4053–4061) now publishes `pollination.factor`, `shortfallPct`, `requiredHivesPerAcre` and `enablingTool: manage_bees` while flowering. No severity alert exists, so the alert half stays open (see SF-3 for the settlement-timing finding). |
| F3 (Low) Contract-discounted settlement | **Still open as documentation only** | `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` includes `sunflower` (1057–1059) and `#CONTRACT_FALLBACK_FACTOR` is 0.8 (1111). This is intentional; no code fix found. Surfaces must state the 0.8 fallback rather than imply a guaranteed oil contract. |

## SF-1 (High) — A pounds-denominated sunflower lot cannot be mechanically dried

- Where: `src/farmbench/tools/registry/storage.ts#dryBatch` (1151; refusal at 1180–1191 returns `NON_GRAIN_LOT` with `enablingTool: 'store_grain'`); `src/farmbench/engine/drying.ts#dryGrainLot` (788, requires `unit === 'bu'`); Night dryer `src/farmbench/engine/automation-effects.ts#settleNightDriedLot` (same bushel-only call); spot rejection hint `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (severe-moisture branch returns `enablingTool: 'manage_storage', action: 'dry_batch', targetMoisturePct: 10`).
- Caller chain: `harvest_field` → `applyHarvestCompletion` mints `unit: 'lb'` from `stand.yieldUnit` (catalog `yield_ceiling.unit.split('/')[0]`) → `store_grain` accepts the `lb` oilseed lot into a `bu` bin by converting at `oilseedLbPerBushel` = 30 (`storage.ts:2460–2500`) → `manage_storage action=dry_batch` → `dryBatch` → `NON_GRAIN_LOT`. The Night dryer also calls `dryGrainLot` on bushel lots only.
- Persisted before/after: before, lot `{unit: 'lb', moisturePct: 18, wetHoldingHours: 0, storageQuality: {handlingClass: 'oilseed', storability: ~0.4}}`; after storage + aeration attempts, `wetHoldingHours` accumulates, `moisturePct` only approaches air equilibrium, `storageQuality.storageLossPct` rises, `grade` falls, `wetHoldingLimitHours` stays stamped. `dry_batch` writes nothing.
- Ledger/NAV effect: no on-farm drying fee or fuel debit can ever post for sunflower; Night `storage`/`heating` loss entries reduce the lot value and NAV; a spot sale above the 15% severe gate is refused, so the lot can sit unsold.
- Evidence class: source-verified; grain-handling bands committed-artifact (`safe_storage_moisture_pct` 8–10, `elevator_drying_gate_pct` 10, `elevator_severe_moisture_pct` 15, typical harvest 15–25).
- Exact fix: in `dryBatch`, mirror `store_grain`/`grainNightShrinkLoss`: when `isOilseedWeightLot(lot)`, convert to bushel-equivalent with `oilseedLbPerBushel(lot.productId)`, plan/dry on that quantity, then convert the dried quantity and moisture back to pounds conserving dry matter (`output = qty × (100 − moisture) / (100 − target)`). Alternatively make `dryGrainLot` accept oilseed weight lots and do the conversion internally, and have the Night dryer use the same path. Keep `dryerBatchOnceKey`/`dryerBatchFeeOnceKey` as the single postings, and fix the `NON_GRAIN_LOT` hint so it never names `store_grain` as the remedy.
- Positive regression: harvest a 2,200 lb/ac sunflower lot at 20% moisture, `store_grain` into a 1,000 bu bin, `manage_storage action=dry_batch targetMoisturePct=10` → `OK`, lot moisture ≈10, quantity reduced by dry-matter conservation (not increased), one drying fee and fuel debit, `dryerBatchOnceKey` recorded; a second identical call returns `ALREADY_DRY` and posts nothing.
- Negative regression: the same 20% lot with no drying → `sell_spot` returns `ELEVATOR_REJECTED`, the Night silo-heating notice posts at >15% moisture / >15 °C / >12 h, and a `dry_batch` call must leave lot quantity, value and cash unchanged (no mint).

## SF-1b (High) — Bushel-bin capacity readers count a pound lot as if its pounds were bushels

- Where: `src/farmbench/engine/storage-logistics.ts#storedQuantityInStructure` (770) sums `lot.quantity` with no unit conversion; readers: `src/farmbench/engine/crop-completion-harvest.ts:696` (harvest `BIN_FULL` gate), `src/farmbench/tools/registry/storage.ts:207` (`get_storage_status`), `:878` (`prep_bin` empty check), `:1280` (`dry_batch` destination gate), `:1931`/`:1965` (`move`), `src/farmbench/tools/registry/machinery-logistics.ts:683`. The writer does convert: `src/farmbench/tools/registry/storage.ts#store_grain` (~2460–2500) computes `lotBushels = lot.quantity / oilseedLbPerBushel` through `#bushelOccupancy`; `engine/market-system.ts` Night and `engine/drying.ts#grainNightShrinkLoss` (726) also convert.
- Caller chain: harvest mints a `30,000 lb` sunflower lot (1,000 bu at 30 lb/bu) → `store_grain` converts and accepts it into a 2,000 bu bin → `get_storage_status` reports `occupiedBu = 30,000`, `availableBu = 0` → `prep_bin`, `dry_batch` with `structureId`, and `move` all refuse → the next `harvest_field` is requeued `BIN_FULL` even though 1,000 bu are free.
- Persisted before/after: before, bin `{capacity: 2000, occupancy: 0}`; after storing the lot, the lot is correctly in the bin but every capacity read says `30,000 / 2,000`. A `move` to an empty 10,000 bu bin is refused because `moveLot.quantity` (30,000 lb) exceeds `availableBu` (10,000).
- Ledger/NAV effect: no cash is mis-posted; harvest orders are requeued, storage moves/prep/drying destinations are blocked, and a missed harvest window can cost yield and grade.
- Evidence class: source-verified.
- Exact fix: add a unit-aware occupancy helper (for example `storedBushelsInStructure(inventory, structureId)` that divides an oilseed lot's pounds by `oilseedLbPerBushel(lot.productId)` and leaves bushel lots alone) and use it in every `capacityUnit === 'bu'` gate; in `move`/`dry_batch` compare bushel-equivalents and convert the accepted quantity back to the lot's pounds. Keep `store_grain`'s writer math as the single conversion authority.
- Positive regression: store a 30,000 lb sunflower lot in a 2,000 bu bin → status shows 1,000 bu occupied and 1,000 bu available; a move into a second 2,000 bu bin succeeds; a subsequent 1,000 bu corn harvest is not `BIN_FULL`.
- Negative regression: a lot that genuinely exceeds the bin (e.g. 2,100 bu of corn into 2,000) is still refused; corn and other bushel-lot occupancy is unchanged; the sunflower lot keeps its `lb` unit and quantity.

## SF-2 (Medium) — Sunflower futures use the per-pound quote as a per-bushel price

- Where: `src/farmbench/engine/markets.ts#futuresQuoteCents` (686) reads `marketPrice(market, crop)` with only a `bushelOnlyCropBlock` guard (flower crops); `src/farmbench/tools/registry/markets.ts#buy_futures` (1141) accepts any crop with a quote and sizes `quantityBu`; `src/farmbench/engine/market-system.ts#futuresMarkOf` marks `quantityBu × price`; option marks at `#optionMarkOf` read `marketPrice(market, position.underlyingCropId)`.
- Caller chain: `buy_futures(crop: 'sunflower', qty: 100)` → `futuresQuoteCents` returns the 25¢/lb spot as if it were 25¢/bu → notional 2,500¢, 8% margin 200¢ → mark and settlement use the same per-pound number times bushels.
- Persisted before/after: position `{crop: 'sunflower', quantityBu: 100, entryPriceCents: 25, marginCents: 200}`; P&L per cent move is 100¢ instead of the 3,000¢ a 30 lb/bu contract would carry. No lot state changes.
- Ledger/NAV effect: margin deposit and P&L are real cash/NAV but under-hedge a pound crop by roughly 30×; forced liquidation and maintenance margin are computed on the wrong notional.
- Evidence class: source-verified; `sunflower: 'lb'` quote at `markets.ts:305–310`.
- Exact fix: in `futuresQuoteCents` (and the option underlying read), convert a pound-quoted oilseed to its bushel basis with `oilseedLbPerBushel(crop)` before quoting, so sunflower is 25 × 30 = 750¢/bu; or reject non-`bu`-quoted crops in `buy_futures`/`open_option` with a coded reason that names `sell_spot` as the pound outlet. Do not change the spot quote.
- Positive regression: `buy_futures(crop: 'sunflower', qty: 30)` quotes 750¢/bu, margin 8% of 22,500¢, and a 1¢/lb spot move (30¢/bu) changes P&L by 900¢, matching 900 lb of spot exposure.
- Negative regression: corn still quotes 500¢/bu and its P&L is unchanged; a pound lot's spot quote remains 25¢/lb.

## SF-3 (Medium) — Harvest pollination is read on the harvest day, not persisted from the flowering window

- Where: `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor` (217) uses today's `effectiveHives` + `rentedHivesForField` and today's weather; it is multiplied into `settledValueFactor` in `#applyHarvestCompletion` (~1323). `src/farmbench/engine/phenology.ts#advanceCropStandTick` persists each day's `pollinationFactor` in `qualityHistory`, but `seasonQualityIndex` (1027) ignores it and harvest recomputes `biologicalYield = yieldPotential × cumulativeQuality`.
- Caller chain: flowering Night tick → `pollinationFactor` → `qualityHistory[].pollinationFactor`; harvest → `harvestPollinationValueFactor` → lot `valueCentsPerUnit`.
- Persisted before/after: field flowers with 0 hives for the whole window (`pollinationFactor` 0.925 daily) → hives are placed the day before harvest → harvest factor 1.075 → lot value 16.2% higher than the flowering service. The reverse (hives during flowering, removed before harvest) drops the lot to 0.925.
- Ledger/NAV effect: ±7.5% of gross lot value (±4,125¢/ac at the 55,000¢ ceiling), plus the hive cost.
- Evidence class: source-verified.
- Exact fix: persist a flowering-window mean pollination factor on the stand (from `qualityHistory` records between flowering and grain-fill) and settle harvest from that persisted value, or require the hive/rental contract to be active across the flowering window. Keep `fieldDecisionProjection.pollination` reading the same persisted value.
- Positive regression: hives through flowering and harvest → harvest factor 1.075; removing hives before harvest leaves the factor at 1.075.
- Negative regression: no hives at flowering, hives only at harvest → the harvest factor stays 0.925 and the paid hive cost earns no yield credit; the observation shows `pollinationPct` 92.5.

## SF-4 (Medium) — The catalog "seed fill" water-sensitivity peak is not wired; the live Ky curve peaks at flowering

- Where: `src/farmbench/catalog/data/crops/sunflower.json` `water_sensitivity_peak: "seed fill"`; `src/farmbench/engine/yield.ts#WATER_STRESS_KY.sunflower` = `{ overall: 0.85, flowering: 1.15 }` (207); `#waterStressStageFor` (253) maps only `flowering`; `#kyForCropStage` (298) falls back to 0.85 for `grain_fill`. The only consumer of `water_sensitivity_peak` is the crop-guide stage list when it equals `boot` (`tools/registry/observability.ts:2011`).
- Caller chain: agronomy ET deficit → `etWaterQualityFactor` → `waterStressCropIdFor`/`waterStressStageFor`/`kyForCropStage` → daily water quality → cumulative quality → harvest yield.
- Persisted before/after: a drought during `grain_fill` prices Ky 0.85; the same deficit during `flowering` prices 1.15. The catalog promises seed fill is the sensitive peak.
- Ledger/NAV effect: through yield and the lot value.
- Evidence class: source-verified; catalog value committed-artifact.
- Exact fix: either add a `grain_fill` (seed-fill) row to `WATER_STRESS_KY.sunflower` and map `grain_fill → 'seed fill'` in `waterStressStageFor`, or change the catalog peak to `flowering` with provenance. Pin the catalog/engine agreement in a cross-reference test.
- Positive regression: drought at `grain_fill` uses the seed-fill Ky (higher than overall) and yields less than the no-drought control.
- Negative regression: no drought → factor 1; drought at flowering keeps 1.15 unchanged.

## SF-5 (Medium) — Sunflower pays the dry-bean Sclerotinia protectant window but gets no deadline-bearing spray-window alert

- Where: `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` (1351) has `dry_bean`, `barley`, `potato` only; `src/farmbench/engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement` (285–350) reads `CROP_SPRAY_WINDOWS.dry_bean` for both `dry_bean` and `sunflower`; `src/farmbench/engine/observe-alerts.ts` calls `cropSprayWindowAlert` with `stand.cropId`, and for sunflower supplies raw `stand.infectionPressure` (not `sclerotiniaDiseasePressure`).
- Caller chain: Night infection pressure → stand; observe → `cropSprayWindowAlert` → null for sunflower; harvest → protectant-window check → disease factor.
- Persisted before/after: a sunflower stand at flowering with 40% Sclerotinia pressure receives `crop:head_rot` (no deadline) but not `crop:spray_window:sunflower:<field>` with `deadlineDay` = flowering + 10 and the action threshold; the protectant window closes silently.
- Ledger/NAV effect: missed protectant → disease factor 0.6 at pressure ≥0.55 and a sample grade cap → material lot-value loss.
- Evidence class: source-verified.
- Exact fix: add a `sunflower` entry to `CROP_SPRAY_WINDOWS` sharing the dry-bean profile/window (`profileId: 'dry_bean_sclerotinia'`, 7 before / 10 after flowering, action 0.2), and compute its alert pressure with `sclerotiniaDiseasePressure({infectionPressure, leafWetnessHours})` in `observe-alerts.ts`.
- Positive regression: sunflower flowering with pressure ≥0.2 → `crop:spray_window:sunflower:...` alert with `deadlineDay` and `enablingTool: spray_field`.
- Negative regression: pressure below threshold or outside the window → no alert; dry-bean output is unchanged.

## SF-6 (Medium) — Unharvested sunflower writes no carry-over marker

- Where: `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (689) lists only `pumpkin` and `dry_bean`; consumers `#unharvestedHistoryMarkers` (719), `#unharvestedCarryoverFitnessFactor` (745), `src/farmbench/engine/scheduler/carry-over.ts#carryOverFieldMarkers` (30); alert mapping `src/farmbench/engine/observe-alerts.ts:1176` (`marker === 'unharvested_pumpkin' ? 'pumpkin' : 'dry_bean'`).
- Caller chain: planting writes a history row with no yield (`withPlantingHistoryQuality`) → year rollover → next planting calls `unharvestedCarryoverFitnessFactor` → no marker for sunflower → 1.0.
- Persisted before/after: sunflower planted and never harvested → history row `{cropId:'sunflower', yearIndex:0, yieldPerAcre: undefined}`; after rollover the successor gets no 6% marker haircut and no `field:unharvested` alert. (`rotationAcceptance` still applies its own interval penalty for the same crop.)
- Ledger/NAV effect: through next season's planting fitness and yield.
- Evidence class: source-verified.
- Exact fix: add `sunflower: 'unharvested_sunflower'` to `UNHARVESTED_HISTORY_MARKERS` and replace the alert ternary with a lookup derived from the marker table so a new marker cannot be mislabelled. If the narrower intent is deliberate, document it in the marker table.
- Positive regression: plant sunflower, never harvest, roll over, plant dry bean or sunflower → carryover fitness <1 and an unharvested alert naming harvest/terminate.
- Negative regression: harvest the sunflower → fitness exactly 1 and no alert.

## SF-7 (Low) — Sclerotinia inoculum in infection pressure counts only same-crop history

- Where: `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (~1930) computes `inoculum = min(1, fieldHistory.filter(r => r.cropId === stand.cropId).length / 3)`; the shared host authority is `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (1652).
- Caller chain: Night weather → `diseaseInfectionPressure` → `infectionPressure` → stand → head-rot alert and harvest disease factor.
- Persisted before/after: two prior dry-bean seasons raise sunflower's rotation-quality penalty but leave `infectionPressure` inoculum at 0 (no same-crop sunflower history).
- Ledger/NAV effect: through head-rot pressure and disease factor.
- Evidence class: source-verified.
- Exact fix: count history records by host group (`ROTATION_PATHOGEN_HOST_GROUPS[record.cropId] === ROTATION_PATHOGEN_HOST_GROUPS[stand.cropId]`) rather than exact crop id.
- Positive regression: sunflower after two dry-bean seasons has higher infection pressure than sunflower after corn under the same weather.
- Negative regression: no history → inoculum 0 and pressure unchanged; an unrelated crop adds nothing.

## SF-8 (Low) — Specialty sunflower-oil commitment is in bushels but settlement quantity is pounds

- Where: `src/farmbench/engine/specialty-contracts.ts` signed contract `unit: specialtyProgrammeUnit(programmeId)` (`bu` for `sunflower_oil`) and `committedQuantity` from the sign tool (`tools/registry/markets-specialty.ts:440, 509`); the settle path compares `contract.committedQuantity - quantity` where `quantity` is the lot's pounds (`markets-specialty.ts:1391`).
- Caller chain: `sign_specialty_contract(quantity: 3000)` → contract `{unit:'bu', committedQuantity:3000}` → settle 90,000 lb → `shortfall = max(0, 3000 − 90000) = 0`.
- Persisted before/after: the unit mismatch is persisted on the contract; today `sunflower_oil` has no `shortfallPenaltyCentsPerUnit`, so no cash is mis-charged (latent).
- Ledger/NAV effect: none today; a future per-unit rate would mis-price 30×.
- Evidence class: source-verified.
- Exact fix: convert `committedQuantity` to the lot's settlement unit (`bu × oilseedLbPerBushel`) before the shortfall comparison, or store the commitment in the settlement unit at signing.
- Positive regression: commit 1,500 bu, deliver 45,000 lb → shortfall 0.
- Negative regression: deliver half → shortfall 750 bu-equivalent, priced only at a programme's published rate (0 for sunflower today).

## SF-9 (Low) — The specialty failed-lot discount is per bushel but applied to a per-pound price

- Where: `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents` (356) calls `#failedLotPriceCents` (331) with `commodityPriceCentsPerBu`; the only caller (`tools/registry/markets-specialty.ts:1375`) passes a per-pound price for a sunflower lot; `FAILED_LOT_DISCOUNT_CENTS_PER_BU` is 40.
- Caller chain: settle specialty → identity gates → `passedSpec === false` branch → `failedLotPriceCents(25)` = `max(0, 25 − 40) = 0`.
- Persisted before/after: today the handler returns `IDENTITY_GATES_FAILED` before this branch for sunflower, so no lot is zeroed; the branch is latent. If reached, a 25¢/lb lot would pay 0 instead of ~23.67¢/lb.
- Ledger/NAV effect: potentially total loss of the lot's payable value (latent).
- Evidence class: source-verified.
- Exact fix: make `identityPreservedSettlementCents` unit-explicit (accept a `unit` and a per-unit failed discount, or convert the price to per-bushel with `oilseedLbPerBushel` before the failed-lot branch and convert back), and convert `FAILED_LOT_DISCOUNT_CENTS_PER_BU` to the per-pound equivalent for oilseed lots.
- Positive regression: an identity-failed sunflower lot settles at `25 − 40/30 = 23.67¢/lb`, not 0.
- Negative regression: a gate-passing lot keeps the current `pounds × cents/lb + 4¢/lb premium`.

## SF-10 (Low) — The catalog planting window ends Jun 15 but the final planting date is Jun 14

- Where: `src/farmbench/catalog/data/crops/sunflower.json` planting window end `6/15`; `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.sunflower` 165 (Jan DOY; Jun 14 in a non-leap year) → `#finalPlantingCoverage` (1020) → `#FINAL_PLANTING_VOID_FACTOR` 0.7 at `src/farmbench/engine/crop-completion.ts:862`.
- Caller chain: `plant_field` publishes both the catalog window and the final planting deadline; completion prices the void factor.
- Persisted before/after: a Jun 15 planting is inside the catalog window (`outsideCatalogWindowWarning` returns null) yet `void_uninsured` (0.7 fitness). Jun 14 is covered.
- Ledger/NAV effect: 30% of yield potential lost on the one boundary day, through stand quality.
- Evidence class: source-verified (calendar conversion).
- Exact fix: align the catalog window end with `FINAL_PLANTING_DAYS.sunflower` (or document the RMA date in the catalog provenance) and surface the disagreement in `plantingWindowsForCrop` so the deadline readout cannot contradict the window.
- Positive regression: Jun 14 planting → `covered`; Jun 15 → `void_uninsured` with the 0.7 factor.
- Negative regression: May 15 planting → covered and inside the optimal window.

## SF-11 (Low) — Growing-crop NAV ignores persisted shatter and bird exposure

- Where: `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` (42) uses `biologicalYieldPerAcre` or `yieldPotential × cumulativeQuality × progress`; `stand.shatterPct` is persisted by `src/farmbench/engine/phenology.ts#advanceCropStandTick` (~806) and bird exposure is derived only at harvest/observation (`wildlife.ts#birdDamagePctForExposure`).
- Caller chain: `computeNav` → `pricers.cropValues` → `growingCropValueCents`.
- Persisted before/after: a mature stand left 60 days has ~24% standing shatter and up to 30% bird exposure, yet NAV marks the full biological value until harvest.
- Ledger/NAV effect: NAV overstatement of an over-mature stand (mark only; cash settles the lower lot).
- Evidence class: source-verified.
- Exact fix: fold `stand.shatterPct` and the harvest-day bird-exposure share into the growing mark (or cap the mark at the harvest estimate), keeping the existing haircut conventions.
- Positive regression: a 60-day-overdue stand marks below a freshly mature stand.
- Negative regression: a freshly mature stand marks as today.

## Severity summary

| Severity | Ids |
|---|---|
| Critical | none |
| High | SF-1, SF-1b |
| Medium | SF-2, SF-3, SF-4, SF-5, SF-6 |
| Low | SF-7, SF-8, SF-9, SF-10, SF-11 |
