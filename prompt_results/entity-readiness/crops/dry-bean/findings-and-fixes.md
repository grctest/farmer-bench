# Findings and fixes — `dry_bean`

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

Counts: **0 Critical / 4 High / 6 Medium / 3 Low**. All findings are source-verified; none are runtime-probed.

---

## DB-01 — High — `storage_sensitive` flag has no live reader

The catalog marks dry beans `storage_sensitive` (`catalog/data/crops/dry_bean.json:72`), but the flag exists nowhere else in `src/` except the schema literal (`catalog/schemas.ts:223`). Storage spoilage is keyed on `lot.unit === 'bu'` and `handling_class` (`market-system.ts:294-331`; `storage.ts:874-882`), not on the flag. The dry-bean-specific fragility the prompt centres on is therefore not a branch in storage or grading; an agent that reads the flag cannot act differently, and a non-flagged grain rots identically.

- **Fix:** in `src/farmbench/engine/market-system.ts#runMarketSystem` (Night shrink block ~`:293-372`) and `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays`, resolve the lot's crop via `findCropDefinition`/`isSpecialtyCrop` and apply a `storageSensitive` spoilage multiplier/grade acceleration only when `crop.flags.includes('storage_sensitive')`; expose the resolved flag in `get_storage_status` (`tools/registry/observability.ts:123-177`) and `get_crop_guide`.
- **Positive regression:** with a `dry_bean` `bu` lot at 18% moisture in a warm bin, Night shrink and grade aging exceed the same lot of a non-flagged grain under identical seed/weather, and `get_storage_status` reports `storageSensitive: true`.
- **Negative regression:** a non-`storage_sensitive` grain lot under the same conditions keeps today's shrink/grade, and a dry-bean lot with no crop id resolves conservatively without crashing.

## DB-02 — High — 35 °C drying-air ceiling is not enforced; heat damage starts at 60 °C and is caller-controlled

`grain-handling.json:179` publishes "Keep drying air below 35 C". The only executable dryer-temperature gate is `drying.ts#heatDamageShare:767-779`, which returns 0 for `dryingTempC ≤ 60`, and `storage.ts:439` takes `dryingTempC` from the caller with default 60. An agent can pass `dryingTempC: 45` and pay no heat damage or grade penalty. `drying.ts:529` `Math.min(35,…)` is an aeration-equilibrium clamp, not a drying-air ceiling.

- **Fix:** add `MAX_DRYING_AIR_TEMP_C = 35` in `src/farmbench/engine/drying.ts`, lower `heatDamageShare`'s onset to that threshold (or add a crop-specific `maxDryingAirTempC` read from `engine/grain-handling.ts`), and in `src/farmbench/tools/registry/storage.ts#dryBatch` clamp/derive the temperature from persisted dryer state rather than `numberArg(input,'dryingTempC',60)`, echoing any override in `ignoredArgs` and stamping `heatDamageShare`/`heat_damaged` grade when exceeded.
- **Positive regression:** `manage_storage dry_batch` with an effective 40 °C air temperature on a wet dry-bean lot produces a positive `heatDamageShare`, a `heat_damaged` grade and reduced `valueCents`; the 35 °C ceiling is visible in `get_crop_guide`/`estimateStorage`.
- **Negative regression:** the same lot dried at ≤35 °C has zero heat damage, dry-matter-conserving shrink and unchanged grade; a caller-supplied `dryingTempC` cannot override the engine-derived ceiling.

## DB-03 — High — shared sunflower ↔ dry-bean Sclerotinia pathogen is not modeled

`crop-quality.ts#rotationPathogenPressure:567-589` and `#diseaseIntervalInoculum:616-633` count only `record.cropId === cropId`; no `sclerotinia` symbol exists anywhere in `src/`. A preceding sunflower crop returns zero pathogen pressure for `dry_bean`; only same-crop dry-bean history is penalised (interval 3). The soybean/alfalfa/cover +2% credit *is* live (`crop-quality.ts:354-355`).

- **Fix:** add a `SHARED_PATHOGEN_HOSTS` map in `src/farmbench/engine/crop-quality.ts` with `dry_bean ↔ sunflower`, and make `rotationPathogenPressure`/`diseaseIntervalInoculum` aggregate host-family history for the target crop; propagate the result through `refinedRotationQualityFactor` (`:359`), `collectPlantingWarnings` (`tools/registry-work-order-planting.ts:121-138`) and `get_field_status`, so rotating away from sunflower lowers pressure.
- **Positive regression:** a field whose last crop was sunflower shows elevated dry-bean pathogen pressure/lower forecast quality; a following soybean or cover crop restores the +2% credit; a second dry-bean season keeps interval-3 pressure.
- **Negative regression:** a field with no sunflower/dry-bean host history returns zero pressure, and unrelated crops (e.g. corn) are unaffected by the new host map.

## DB-04 — High — humidity/leaf-wetness disease pressure reaches settlement only for corn/soybean

`agronomy.ts:1277-1278` persists stand `infectionPressure` and `leafWetnessHours`, and `observe-alerts.ts:898-903` fires a spray advisory, but `crop-completion.ts:1070-1089` applies the disease yield/grade branch only to `corn`, `corn_early` and `soybean`. For dry beans the fungicide window is advisory: `hasFungicide` is read only in the wheat/barley/potato branches (`:1036-1069`), so a skipped Sclerotinia spray has no persisted quality or cash consequence beyond generic profile loss.

- **Fix:** extend the disease branch in `src/farmbench/engine/crop-completion.ts` (`:1070-1089`) to `dry_bean`, sourcing the loss band from `PEST_PROFILES` and gating `diseaseFactor`/`diseaseGrade` on the completed fungicide spray (`hasFungicide`) and `stand.infectionPressure`; publish the same pressure in `get_field_status` and `get_spray_stop_status`.
- **Positive regression:** a dry-bean stand with high `infectionPressure` and no completed fungicide spray mints a lower-graded/lower-value lot; a timely label-compliant fungicide restores grade/value.
- **Negative regression:** a dry stand with zero infection pressure or a completed spray keeps the neutral disease factor; corn/soybean behavior is byte-identical.

## DB-05 — Medium — `get_crop_guide` publishes no dry-bean-specific decision data

`observability.ts:777-879` returns `ZONE_GDD_TARGETS[crop]` (1100 for dry bean, `crop-zones.ts:124`) and a generic bulletin with a generic `safe storage ≤ 15.5%` (`ZONE_SAFE_MOISTURE_PCT`, `crop-zones.ts:167`). The agent cannot read the May 15–Jun 20 / Sep 20–Oct 20 windows, final day 170, 35 ¢/lb, 15% safe moisture, 35 °C ceiling or Sclerotinia warning from the tool designed to publish them.

- **Fix:** in `src/farmbench/tools/registry/observability.ts#get_crop_guide`, resolve `findCropDefinition(catalog, crop)` and the grain-handling profile and add a `cropGuide` block with `plantingWindow`, `optimalWindow`, `finalPlantingDayForCrop`, `harvestWindow`, `basePrice`, `safeStorageMoisturePct`, `maxDryingAirTempC`, `testWeight` and shared-pathogen note, keeping the generic bulletin for unrecognised crops.
- **Positive regression:** `get_crop_guide(crop='dry_bean')` returns all seven dry-bean values and matches the catalog committed artifact.
- **Negative regression:** `get_crop_guide(crop='unknown')` returns the current generic bulletin without throwing; `crop='corn'` remains unchanged.

## DB-06 — Medium — catalog 40 lb/ac N target conflicts with 126 kg/ha uptake demand; over-application maturity/moisture effect absent

`dry_bean.json:103` publishes 40 lb/ac N (used only by `catalog/economics.ts#nitrogenCostCentsPerAcre`), while `nutrient-demand.ts:192-196` sets dry-bean baseline N to 126 kg/ha (~112 lb/ac) with no `biologicalNitrogenFixationFraction`. Uptake stresses the crop against a demand nearly 3× the advertised target. Salt-burn exists (`crop-nutrients.ts:246-288`) but nothing delays maturity or raises harvest moisture from excess N; harvest moisture comes from profile+weather (`crop-completion.ts:831-837`).

- **Fix:** reconcile `src/farmbench/engine/nutrient-demand.ts` dry-bean baseline to the catalog 40 lb/ac (≈45 kg/ha) or add an explicit `biologicalNitrogenFixationFraction` and document the split; add an over-N maturity/moisture overlay in `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion` keyed on `stand.soilNutrientUptakeKgHa` vs demand.
- **Positive regression:** a 40 lb/ac dry-bean N plan meets sufficiency without stress; an over-application raises estimated harvest moisture / delays stage advance and lowers realised value.
- **Negative regression:** a zero-N plan still shows N stress; other crops' baselines and over-N behavior unchanged.

## DB-07 — Medium — `CONTRACT_FALLBACK_FACTOR = 0.8` unreachable for dry beans

`CONTRACT_GATED_CROPS` contains only potato, sugar_beet and pumpkin (`timing-curves.ts:797-801`), so `contractSettlementMode('dry_bean', false)` returns `'contract'` and `contractFactor = 1` (`crop-completion.ts:953-955`). A dry-bean lot with no signed buyer never takes the advertised 0.8 spot/feed fallback.

- **Fix:** add `dry_bean` to `CONTRACT_GATED_CROPS` in `src/farmbench/engine/timing-curves.ts` (and the matching warning list in `tools/registry-work-order-planting.ts:162-167`), then verify `hasOpenContractForCrop` recognises the channels dry beans can actually sign.
- **Positive regression:** an unsigned dry-bean lot settles at 0.8× reference with a published `spot_fallback` notice; a signed buyer settles at full contract factor.
- **Negative regression:** potato/sugar_beet/pumpkin behavior unchanged; corn/soybean never gain the fallback.

## DB-08 — Medium — Sep 20–Oct 20 harvest window is advisory, not a gate

The catalog publishes the window (`dry_bean.json:45-58`), but `createHarvestWorkOrder` gates only on `stage === 'mature'`, trafficability and frost (`registry-work-order-harvest.ts:56-110`). With 1100 °C-days at the calibrated ~12 GDD/day, a late-May planting matures roughly three weeks before Sep 20; harvesting at the earliest window date already incurs delay/shatter loss (`timing-curves.ts#shatterLossFactor:497-511`, `harvest-moisture.ts#moistureCoupledHarvestLossPct:342-365`).

- **Fix:** either enforce `cropCalendarWindow(crop.harvest.window)` in `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` with an actionable `OUTSIDE_HARVEST_WINDOW` code and enabling tool, or recalibrate the dry-bean GDD target/maturity so maturity aligns with the published window; publish the window via DB-05.
- **Positive regression:** a harvest order before Sep 20 or after Oct 20 is rejected with a specific code, and an in-window order succeeds; the delay loss no longer applies at the first in-window day.
- **Negative regression:** other crops' harvest gating (maturity/trafficability/frost) is unchanged; a frost-overridden in-window harvest still works.

## DB-09 — Medium — wet-holding clock is stamped at bin entry, not at harvest

The prompt expects a wet holding clock that starts at harvest. `drying.ts#wetHoldingClockAtHarvest:606-639` is called only from `storage.ts:1288` inside `store_grain`; `applyHarvestCompletion` never stamps it. A wet lot left unstored through Night takes open-air shrink (`market-system.ts:319-322`) but carries no `wetHoldingHours`/limit and cannot raise `SILO_HEATING` until the agent explicitly stores it.

- **Fix:** in `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion`, call `withWetHoldingClockAtHarvest(baseLot, {moisturePct: harvestMoisturePct, safeStorageMoisturePct: handlingProfile?.safe_storage_moisture_pct?.max, shortTermHoldingHoursMin: handlingProfile?.short_term_holding_hours?.min})` before returning the lot; keep the `store_grain` stamp as idempotent.
- **Positive regression:** a 18% dry-bean lot is minted with a positive wet-holding clock; Night decrements it, emits `WET_HOLDING_LIMIT`/`SILO_HEATING` and prices shrink without an extra tool call.
- **Negative regression:** a ≤15% lot is minted clean with no clock; invariants at `invariants.ts:382-401` still pass.

## DB-10 — Medium — dry beans absent from stage-specific Ky ET path

`yield.ts#WATER_STRESS_KY:190-197` has no dry-bean group and `waterStressCropIdFor:201-221` returns `undefined`, so `agronomy.ts#waterQualityFactor:122-129` falls back to generic soil water stress despite the catalog's `water_sensitivity_peak: "pod set"` (`dry_bean.json:70`). Stage-specific water-yield response is a documented dry-bean mechanic that never reaches the stand.

- **Fix:** add a `dry_bean` Ky group (overall + pod-fill stage) in `src/farmbench/engine/yield.ts` and map the dry-bean `grain_fill` stage to it in `waterStressStageFor`, consistent with the calibration band authority.
- **Positive regression:** an ET deficit during pod fill reduces dry-bean `cumulativeQuality`/yield more than the same deficit during vegetative stage; `get_field_status.waterStressKyStage` is populated.
- **Negative regression:** a fully watered dry-bean stand keeps factor 1; other crops' Ky groups unchanged.

## DB-11 — Low — stone sensitivity and stage-name drift

`soil-grading.ts#STONE_SENSITIVE_CROPS:173-176` covers only potato/sugar_beet, so dry beans on stony ground do not draw the harvest stone dockage despite the prompt's "stone ceiling" expectation. Phenology stages use generic `grain_fill` (`phenology.ts:37-42`) and the guide's stage list says `grain_fill` (`observability.ts:825-832`) rather than "pod fill".

- **Fix:** add `dry_bean` to `STONE_SENSITIVE_CROPS` (or a dry-bean-specific stone dock band) in `src/farmbench/engine/soil-grading.ts`, and add an alias label in `src/farmbench/tools/registry/observability.ts#get_crop_guide` mapping `grain_fill → pod fill` for `dry_bean` without changing the machine stage id.
- **Positive regression:** a stony dry-bean field shows a stone warning and reduced lot value; the guide reports "pod fill".
- **Negative regression:** non-stone-sensitive crops unchanged; stage machine ids and golden hashes remain stable.

## DB-12 — Low — co-op contract channel excludes dry beans

`markets.json:32-40` lists `coop_contract` crop_ids as corn/soybean/winter_wheat/sugar_beet only. Dry beans can sell to `spot_elevator`, `direct_csa` and `food_hub` but not the advertised co-op contract channel; `coop_contract` is otherwise a valid elevator delivery destination (`logistics.ts:95,114`).

- **Fix:** add `dry_bean` to the `coop_contract.crop_ids` array in `src/farmbench/catalog/data/markets/markets.json` and confirm `sell_direct`'s channel-type gate (`market-channels.ts:336-346`) or route the co-op through `sell_spot` destination with the same settled price.
- **Positive regression:** a dry-bean lot can be sold/delivered to `coop_contract` at the settled grade price.
- **Negative regression:** unknown channels and non-listed crops still return `VALIDATION_ERROR`/`UNKNOWN_CHANNEL`.

## DB-13 — Low — `heat_damaged` grade absent from the grade table

`storage.ts:446` mints grade `heat_damaged` when `heatShare > 0`, but `GRADE_DISCOUNTS` (`market-sale-paths.ts:22-37`) has no entry, so it falls back to `DEFAULT_GRADE_DISCOUNT = 0.05` — the same haircut as `US No. 3` and less than `sample`.

- **Fix:** add `heat_damaged: <published band>` to `GRADE_DISCOUNTS` in `src/farmbench/engine/market-sale-paths.ts` (and `elevator.ts` canonical mirror) so an overheated lot prices consistently with its quality label.
- **Positive regression:** a `heat_damaged` dry-bean lot earns less than `US No. 3` at every outlet.
- **Negative regression:** all existing grades keep their current discounts; unknown grades still use the conservative fallback.
