# Findings and fixes — dry bean

Severity: Critical / High / Medium / Low. Every finding is source-verified against the current tree; none is runtime-probed (no probe authorized). Prior reports in this folder are historical leads only.

## Resolved since prior audit

The prior audit in this folder was consulted as history and re-checked against source.

| Prior finding | Status now | Implementing / contradicting symbol |
|---|---|---|
| F1 (Medium) — buyer-gate breadth not proven across all three outlets | **Resolved** for every reachable cash outlet | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` + `#lotQualityPricingInputs`; spot `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; food hub/CSA `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`; coop `src/farmbench/tools/registry/community.ts` (`deliver_to_coop` → `#spotQuoteForLot`); elevator `src/farmbench/tools/registry/logistics.ts#settleElevator`. Caller price keys are echoed in `ignoredArgs`. Caveat: unit gates still keep `lb` lots out of coop/elevator (F1 below). |
| F2 (Low) — dryer-temperature warning is not a lot-level alert | **Still open, now High** | `src/farmbench/engine/drying.ts#effectiveDryingAirTempC` defaults to 60 °C; no writer for `state.dryer.airTemperatureC`; see F4. |
| F3 (Low) — Sclerotinia pressure has season-level but not lot-level provenance ("no defect found") | **Not sustained** | The settlement path is live (`#sclerotiniaHarvestSettlement`), but `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`'s dry-bean branch is never reached (F8) and `#PEST_PROFILES.dry_bean_sclerotinia` is described as provisional without the flag (F9). |

The prior README also asserted that pod shatter and the unharvested carry-over marker were "implemented with live callers". That historical claim is **not sustained**: see F2 and F3.

---

## F1 (Critical) — Dry bean is minted in `bu` on the zoned path and in `lb` on the whole-field path

**Where**
- `src/farmbench/engine/crop-zones.ts#plantZone` — `yieldUnit: input.yieldUnit ?? 'bu'`.
- `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` — passes `catalogMaxYield` from the catalog (2,000 lb/ac) and `zoneReferencePrice` (35 ¢/lb) but no `yieldUnit` for non-flower crops.
- `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` — whole-field stand takes `yieldUnit` from `crop.yield_ceiling.unit` (`lb`).
- `src/farmbench/catalog/data/crops/dry_bean.json` (committed-artifact) — `yield_ceiling: 2000 lb/ac`, `base_price: 35 ¢/lb`.
- `src/farmbench/catalog/data/grain-handling.json` (committed-artifact) — dry-bean test weight 60 lb/bu.
- Downstream unit gates: `src/farmbench/tools/registry/storage.ts#dryBatch` (`NON_GRAIN_LOT`), `#store_grain` (`NON_GRAIN_STORAGE_PROFILE`), `src/farmbench/tools/registry/logistics.ts#haul_load` (`VALIDATION_ERROR`), `src/farmbench/tools/registry/community.ts` `deliver_to_coop` (`VALIDATION_ERROR`), `src/farmbench/engine/market-system.ts#createMarketSystem` (Night shrink only for `bu`/oilseed).
- Per-bushel charge: `src/farmbench/tools/registry/logistics.ts#settleElevator` calls `elevatorDryingFeeCents(quantity, moisturePct, dryingGate, 8)`.

**Caller chain**
`plant_field` → `createZonedPlantingWorkOrder` → scheduler completes plant → `applyZoneDECommit` → `plantZone` (zoned, `bu`) versus `applyPlantCompletion` (whole-field, `lb`) → harvest lot inherits `stand.yieldUnit` (`src/farmbench/engine/crop-completion-harvest.ts#harvestToInventory`, `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`) → storage/dry/haul/coop/elevator gates read `lot.unit`.

**Persisted before/after**
- Before: no stand.
- After zoned plant: `zone.cropStand.yieldUnit = 'bu'`, `yieldPotentialPerAcre` derived from 2,000 lb/ac.
- After whole-field plant: `field.cropStand.yieldUnit = 'lb'`.
- At harvest: a 40-acre zoned crop mints ≈ 80,000 `bu` (2,000 × 40) while the whole-field crop mints ≈ 80,000 `lb` (≈ 1,333 bu at 60 lb/bu).

**Ledger/NAV effect**
Revenue is numerically preserved only by coincidence (35 ¢ per unit × 80,000 units on both paths ≈ $28,000). Every absolute per-bushel charge is ~60× too large on the zoned path: elevator drying at 20 % moisture is `2 points × 8 ¢ × 80,000 = $12,800` (half the crop) and at 22 % is `$25,600`; the 1,000-bu bin holds 1/80 of the crop; truck loads and dryer fuel scale with 80,000. A contracted specialty premium of 90 ¢/bu would pay $72,000 instead of $1,200. On the `lb` path the same lot cannot be stored, dried, hauled, coop-delivered or elevator-settled at all, and Night shrink/heating is skipped.

**Exact fix**
Pick one unit basis and thread it through every seam.
- Preferred: pass the catalog unit into `plantZone` for every crop (`yieldUnit: crop.yield_ceiling?.unit.split('/')[0]` from `applyZoneDECommit`), so a dry-bean stand is `lb` everywhere; then generalize the weight-lot conversion (`isOilseedWeightLot`/`oilseedLbPerBushel` in `src/farmbench/engine/crop-quality.ts`) to a grain-aware `grainWeightLbPerBushel` covering any lot with a published test weight, and use it in `store_grain`, `dry_batch`, `haul_load`, `deliver_to_coop`, `settle_elevator` and the Night shrink.
- Alternative: convert the catalog `yield_ceiling` and `base_price` to bushels at 60 lb/bu at harvest for both paths, so the stand is `bu` everywhere with the real bushel count.

**Negative regression**
Plant `dry_bean` on the zoned opening field and on an unzoned field with the same seed, grow to harvest, cut both. Assert (a) harvested revenue is equal within rounding, (b) `lot.quantity` agrees after converting one side at 60 lb/bu, and (c) both lots are accepted by `store_grain`, `dry_batch`, `haul_load`, `deliver_to_coop` and `settle_elevator`. Today it fails on (b) and (c), and zoned elevator drying charges ~60× the real fee.

**Positive regression**
After the fix, a wet 40-acre dry-bean lot at 20 % moisture settles an elevator drying fee of `8 ¢ × real bushels × 2 points` and the specialty premium is paid per real bushel; a dry lot takes no heat damage and both field shapes hash to the same revenue.

---

## F2 (High) — Dry-bean pod shatter is bypassed on the zoned path, flat per field, year-relative, and never settled while standing

**Where**
- `src/farmbench/engine/crop-quality.ts#dryBeanPodShatterLb` (uses `acres` only as a `> 0` check; `raw = min(400, past × 12)`).
- `#DRY_BEAN_SHATTER_MAX_LB = 400`, `#DRY_BEAN_SHATTER_DEADLINE_DAY = 234`.
- `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` exposure block (prices canola shatter and sunflower bird damage, not dry bean).
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (whole-field only, `harvestDay: completedClock.day`).
- `src/farmbench/engine/phenology.ts#advanceCropStandTick` writes `stand.shatterPct` via `#standingShatterPct`; the only reader is `src/farmbench/engine/observe-alerts.ts`.

**Caller chain**
Night stand advance → `shatterPct`; `harvest_field` → zoned settlement (generic `#shatterLossFactor`) or whole-field completion (`#dryBeanPodShatterLb`) → harvested quantity.

**Persisted before/after**
Before: mature stand, `shatterPct` 0. After 20 days past maturity: `shatterPct` recorded; at harvest the zoned lot loses the generic share while the whole-field lot loses `min(400, days × 12)` lb.

**Ledger/NAV effect**
Reduced harvested quantity and lot value; no separate posting.

**Exact fix**
Call `#dryBeanPodShatterLb` from both harvest paths using an absolute day (`src/farmbench/core/calendar.ts#absoluteRunDay`) and scale by acres (or publish a per-acre cap); settle `stand.shatterPct` into harvest quantity or termination value so a never-harvested stand cannot keep full NAV.

**Negative regression**
Harvest a mature dry bean on day 244 in year 1 on a whole-field and on a zoned field; assert both report the same `dryBeanShatterLb` and quantity reduction. Skip year 1 and harvest on year 2 day 100; assert shatter is not reset to zero. Today the zoned path reports none, the whole-field path caps at 400 lb for any acreage, and year 2 resets.

**Positive regression**
Harvest on day 224 and on day 234: zero shatter. Harvest day 235: `12 lb/ac` (after the fix). Terminate a never-harvested stand: its NAV no longer counts the shatter share.

---

## F3 (High) — Skipped-harvest memory has no producer

**Where**
- `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS`, `#hasUnharvestedHistoryMarker`, `#unharvestedHistoryMarkers`, `#unharvestedCarryoverFitnessFactor`.
- Writers: `#withFieldHistory`, `#withFieldHistoryOncePerCropYear`, `src/farmbench/engine/crop-completion-harvest.ts#withHarvestHistoryOncePerCropYear`, `src/farmbench/engine/crop-operations.ts` (cover termination), `src/farmbench/engine/crop-completion.ts` (flower final cut). Every writer passes a numeric yield.
- Readers: `src/farmbench/engine/scheduler/carry-over.ts#carryOverFieldMarkers`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` (`#unharvestedCarryoverFitnessFactor`).

**Caller chain**
Plant → grow → skip harvest → frost fails the stand → `terminate_crop` (writes no history for non-cover) or `replant: true` → next season sees no dry-bean row.

**Persisted before/after**
Before: no row. After year rollover: still no row with `yieldPerAcre === undefined`; `unharvestedCarryoverFitnessFactor` returns exactly 1; no `field:unharvested` alert.

**Ledger/NAV effect**
None. The next season pays no pathogen/weed/residue carry penalty.

**Exact fix**
Write one yield-less history row at the year boundary (or at termination/replant of a stand whose `plantingYear < currentYearIndex`) through `#withFieldHistory(field, stand.cropId, stand.plantingYear)` with no yield; keep the `(cropId, yearIndex)` key so a later harvest can fill the yield.

**Negative regression**
Plant dry bean, never harvest, advance past day 365 twice, then plant the next crop; assert `fieldHistory` contains `{cropId: 'dry_bean', yearIndex: 0, yieldPerAcre: undefined}`, `unharvestedCarryoverFitnessFactor < 1`, and the `field:unharvested` alert is present. Today all three fail.

**Positive regression**
Harvest normally: the row carries a yield, no marker, fitness exactly 1, no alert.

---

## F4 (High) — The 35 °C dry-bean drying ceiling is disclosed, not enforced, and no public action can set a safe temperature

**Where**
- `src/farmbench/engine/drying.ts#DRY_BEAN_MAX_DRYING_AIR_TEMP_C` (35), `#maxDryingAirTempCForCrop`, `#effectiveDryingAirTempC` (returns `MAX_DRYING_AIR_TEMP_C` 60 when the dryer setting is absent), `#cropHeatDamageShare`, `#planDryerBatch`.
- `src/farmbench/tools/registry/storage.ts#dryBatch` (reads `effectiveDryingAirTempC(asRecord(persistedDryer))`, then stamps `heat_damaged` and the value cut).
- `src/farmbench/engine/automation-effects.ts#settleNightDriedLot` (uses generic `#heatDamageShare`, not crop-aware) and `#autoGrainDrying` (calls `planDryerBatch` without crop/temperature options).
- `src/farmbench/engine/state/types.ts#DryerAssetState.airTemperatureC` (validated, never written) and `src/farmbench/engine/automation-profiles.ts` `grain_dryer_controller`.

**Caller chain**
`manage_storage dry_batch` → `dryBatch` → `effectiveDryingAirTempC(state.dryer)` → `planDryerBatch({dryingTempC, cropId})` → `heatShare` → lot grade/value. No tool writes `state.dryer.airTemperatureC`; no opening creates `state.dryer`; buying `grain_dryer_controller` does not create one.

**Persisted before/after**
Before: sound wet lot. After: `grade: 'heat_damaged'`, `heatDamageShare > 0`, `heatDamageApplied`, lower `valueCents`.

**Ledger/NAV effect**
Inventory value falls; dryer fee and fuel post; NAV falls.

**Exact fix**
Add a public dryer setting (e.g. `manage_storage action: 'set_dryer'` with `airTemperatureC` bounded 20–60), cap dry-bean drying at 35 °C unless an explicit `allowHeatDamage` override, make `effectiveDryingAirTempC` crop-aware, route the Night controller through `cropHeatDamageShare` with crop context, and either create `state.dryer` when the controller is bought or remove the controller's promised Night effect.

**Negative regression**
`manage_storage dry_batch` a wet dry-bean `bu` lot with no dryer setting: assert today `dryingTempC === 60`, `heatDamageShare > 0`, `grade === 'heat_damaged'`, and that no registered tool can lower the temperature.

**Positive regression**
After the fix: set 30 °C, dry → `heatDamageShare === 0`, grade not `heat_damaged`; request 45 °C for beans → refusal or an explicit override that forecasts the share before the batch.

---

## F5 (High) — Splits and foreign-material evidence cannot be produced

**Where**
- Reads only: `src/farmbench/engine/market-sale-paths.ts#lotQualityPricingInputs`, `#SettledLotPricingInput.splitsPct/foreignMaterialPct`; `src/farmbench/engine/crop-quality.ts#cropQualityRefusal`, `#dryBeanDockCentsPerLb`, `#DRY_BEAN_REFUSAL_SPLITS_PCT` (10), `#DRY_BEAN_REFUSAL_FM_PCT` (6).
- No writer anywhere: harvest stamps `harvestReport.crackedGrainPct`, not `lot.splitsPct`; no cleaning/sampling tool sets foreign material.

**Caller chain**
Harvest → lot (no splits/FM) → sale (`lotQualityPricingInputs` passes nothing) → dock/refusal never fire.

**Persisted before/after**
No change: the fields stay absent on every lot.

**Ledger/NAV effect**
None, because the consequence cannot occur. The published refusal matrix is dead for this crop.

**Exact fix**
Derive splits from combine cracked grain and foreign material from header/sieve/rock dockage at `src/farmbench/engine/harvest.ts#harvestToInventory`, stamping `lot.splitsPct`/`lot.foreignMaterialPct`; or add a paid sample/cleaning action that measures them. Then the existing shared refusal prices them at every outlet.

**Negative regression**
Attempt to create a dry-bean lot with `splitsPct > 10` or `foreignMaterialPct > 6` using public tools; assert the field is produced (today it is not) and that `sell_spot`, `sell_direct(food_hub)` and `deliver_to_coop` all return `CROP_QUALITY_REFUSED` with `zeroPayable`.

**Positive regression**
A lot with 4 % splits sells with the 8 ¢/lb dock; a sound lot sells with no dock.

---

## F6 (Medium) — Persisted refusal reason is never written, so weaker outlets cannot honour a sale refusal

**Where**
- `src/farmbench/engine/market-sale-paths.ts#withPersistedRefusalReason` (exported, no caller), `#SettledLotPricingInput.refusalReason`.
- Consumers: `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock`, `src/farmbench/engine/community.ts#donationOutletDecision`, `src/farmbench/engine/lender.ts#collateralOutletLotDecision`.

**Caller chain**
Sale refuses a lot → nothing persists the reason → donation/collateral re-read only hold/unsound grade → a sample or over-moisture lot stays pledgeable at book value.

**Persisted before/after**
Before: no `refusalReason`. After a refused sale: still none.

**Ledger/NAV effect**
A refused lot keeps its booked value as collateral, so borrowing base and NAV are overstated relative to what any buyer will pay.

**Exact fix**
Call `withPersistedRefusalReason(lot, saleRefusal)` in every refusal branch before returning (spot, direct, coop, elevator), or make the shared outlet gate recompute `cropQualityRefusal` instead of reading a persisted field.

**Negative regression**
Refuse a dry-bean lot (>22 % moisture) at `sell_spot`, then pledge it; assert the collateral value is zero. Today it is the lot's book value.

**Positive regression**
A sound lot pledges at book value; after the fix a refused lot pledges at zero and donation reports `LOT_REFUSED`.

---

## F7 (Medium) — Harvest-window gate applies only to whole-field harvest, while the shatter alert recommends a harvest that path refuses

**Where**
- `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` (zoned branch returns before the `date_range` window check).
- `src/farmbench/engine/observe-alerts.ts` (`crop:bean_shatter`, `enablingTool: 'harvest_field'`).

**Caller chain**
Alert → `harvest_field` → unzoned: `OUTSIDE_HARVEST_WINDOW` after Oct 20; zoned: booked with no window check.

**Persisted before/after**
None until the order is booked; the inconsistency is in the refusal code.

**Ledger/NAV effect**
An unzoned agent cannot act on the alert; a zoned agent can harvest arbitrarily late with only the generic shatter factor.

**Exact fix**
Apply the window check to both branches through one shared helper, and stop recommending `harvest_field` once the window is closed (recommend `terminate_crop`/`get_field_status` instead).

**Negative regression**
On day 240, invoke `harvest_field` on mature dry bean in an unzoned and a zoned field; assert both return the same code. Today unzoned returns `OUTSIDE_HARVEST_WINDOW` and zoned books an order.

**Positive regression**
On day 220 both shapes book; on day 240 both refuse with the same code and the alert points at a legal action.

---

## F8 (Medium) — The dry-bean Sclerotinia branch of `harvestQualityOverlay` has no caller that supplies its inputs

**Where**
- `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (branch requires `input.sclerotiniaPressure !== undefined`).
- Callers: `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`, `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/forage.ts` — none passes `sclerotiniaPressure`/`sprayedProtectant`.

**Caller chain**
Harvest → `harvestQualityOverlay` returns the neutral default for dry bean → `sclerotiniaHarvestSettlement` separately grades the lot.

**Persisted before/after**
The overlay writes no grade; settlement writes the grade. No state change from the dead branch.

**Ledger/NAV effect**
None today, but two authorities for one decision invite drift.

**Exact fix**
Either delete the branch and keep `#sclerotiniaHarvestSettlement` as the single authority, or pass the pressure/protectant and remove the duplicate settlement.

**Negative regression**
With high pressure and a protectant spray, assert `harvestQualityOverlay(...).grade === sclerotiniaHarvestSettlement(...).diseaseGrade`. Today the overlay returns `null` while settlement returns US No. 2/sample.

**Positive regression**
After the fix, sprayed and unsprayed cases agree between the two readouts (or only one exists).

---

## F9 (Low) — `dry_bean_sclerotinia` is described as provisional but is treated as settlement-grade

**Where**
- `src/farmbench/engine/pests.ts#PEST_PROFILES.dry_bean_sclerotinia` (comment: "Provisional loss/efficacy band"; no `provisional: true`).
- `#profileForCropState` excludes only profiles flagged `provisional === true`.

**Caller chain**
`cropWeatherStress` and harvest settlement select the profile and use `maxYieldLossPct`/`treatmentEfficacy` as calibrated values; disclosure will not label it provisional.

**Persisted before/after**
`infectionPressure` and disease grade persist without a provisional basis label.

**Ledger/NAV effect**
Settlement uses a band that is documented as uncalibrated without saying so.

**Exact fix**
Either add the `provisional: true` flag and pass an explicit `includeProvisional` only at the dry-bean settlement sites, or remove the "provisional" comment and register the band with its source in `PROVISIONAL_REGISTER`/`SOURCE_REGISTER`.

**Negative regression**
`get_field_status` on a dry bean with disease pressure; assert the profile's provisional disclosure is present if the band is provisional. Today it is absent.

**Positive regression**
After the fix, disclosure and settlement agree on the band's status.

---

## F10 (Low) — Dead dry-bean helper and bare deadline literals

**Where**
- `src/farmbench/engine/storage-logistics.ts#siloHeatingRiskLots` — no production caller (the live path calls `#siloHeatingRisk` inline in `src/farmbench/engine/market-system.ts`).
- `src/farmbench/engine/crop-quality.ts#DRY_BEAN_SHATTER_DEADLINE_DAY = 234` — bare run-day literal for Oct 20.
- `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS.dry_bean = 170` (Jun 19) versus the catalog planting window ending Jun 20.

**Exact fix**
Remove or route `siloHeatingRiskLots`; derive 234 from `runDayFromCalendarDate(10, 20)`; align the final planting day with the catalog window.

**Negative regression**
Assert `DRY_BEAN_SHATTER_DEADLINE_DAY === runDayFromCalendarDate(10, 20)` and that a Jun 20 planting is not simultaneously inside the catalog window and uninsured.

**Positive regression**
Both assertions pass and the storage readout uses one heating helper.

---

## F11 (Low) — Dry-bean alert contract fields are incomplete

**Where**
- `src/farmbench/engine/market-system.ts` `WET_HOLDING_LIMIT` notice (no `enablingTool`).
- `src/farmbench/engine/observe-alerts.ts` `crop:bean_shatter` and `crop:head_rot` (no `deadlineDay`).

**Exact fix**
Add `enablingTool: 'manage_storage'` (aerate/prep_bin) to the wet notice and `deadlineDay` to the shatter/head-rot alerts.

**Negative regression**
Assert every dry-bean alert/notice carries a resolvable `enablingTool` and a deadline where one exists. Today the wet notice has none and two alerts have no deadline.

**Positive regression**
After the fix `#enablingToolCoverageReport` resolves every hint and the shatter alert's day is bounded.
