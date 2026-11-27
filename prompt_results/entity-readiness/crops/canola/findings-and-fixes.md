# Findings and fixes — `canola` entity

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified**. No dispatcher probe was run, so no finding claims runtime success or a runtime-confirmed crash. Total: **0 Critical / 4 High / 9 Medium / 5 Low**.

---

## High

### CAN-01 — Legume +2% rotation quality is wrongly granted to canola

- **Where:** `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor:354-355` — `if (last === 'soybean' || last === 'alfalfa' || last === 'cover_mix') factor *= 1.02;` with no gate on the *successor* crop. Live caller: `src/farmbench/engine/agronomy.ts:1314` → `managementQuality` → `dailyQualityProduct` → `cumulativeQuality` → `settledValueFactor` (`crop-completion.ts:1138-1147`) → lot value → NAV.
- **Why High:** the prompt states the legume rotation credit "explicitly does not apply to canola despite it being an oilseed"; a preceding soybean/alfalfa/cover mix silently gives canola a +2% yield/value bonus. This is the exact broad-predicate case §5 warns about, and it reaches cash and NAV.
- **Fix:** in `refinedRotationQualityFactor`, gate the +2% on a successor that is a legume or an explicitly credited successor, e.g. add a `rotationQualityCreditEligibleSuccessor(cropId)` predicate (legumes and the crops named in the design doc) and require it at `:354`; keep the pathogen/weed penalties unchanged. Add a canola-specific negative case in `tests/unit/*crop-quality*`.
- **Positive regression:** canola after a favorable non-legume (e.g. corn) earns no +2%; a credited legume-successor crop still earns +2%.
- **Negative regression:** canola planted after soybean/alfalfa/cover_mix gets exactly the same `managementQuality` and graded lot `valueCents` as canola after a non-legume with identical history otherwise.

### CAN-02 — No specialty oil programme resolves for canola

- **Where:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:584-693` contains only `ip_corn`, `ip_soybean`, `malting_barley`, `high_oleic_soybean`, `ethanol_processor`. `seed-canola` exists in `catalog/data/products/seed.json:118-119` but is in no `approvedSkuIds`. Downstream gates (`market-system.ts:1006-1031`, `specialtyIdentityGates:760`, `specialtyProgrammePremiumCentsPerBu:709`) are live but have no canola programme to bind.
- **Why High:** the prompt requires a specialty oil contract "with its own quality gates and price spread" and an approved SKU; the entire advertised canola premium channel is dead. A caller-supplied `programmeId` for canola is rejected as an unknown programme at sale.
- **Fix:** add a canola oil programme to `SPECIALTY_PROGRAMME_TERMS` with `approvedSkuIds: ['seed-canola']`, a distinct `premiumCentsPerBu`, `documents`, obligations (oil/free-fatty-acid or identity thresholds) and traps; wire `isApprovedSeedSku`/`seedSkuGateMet` and `specialtyIdentityGates` to those terms; expose it through `markets-specialty.ts#get_specialty_programmes`.
- **Positive regression:** a canola lot with the approved SKU, cleanout/off-type/identity evidence and in-spec oil quality earns the programme premium in cash.
- **Negative regression:** off-type, unclean or unapproved-SKU canola lots lose the premium and settle at commodity/ failed-lot price; a forged `programmeId` label cannot bypass `specialtyIdentityGates`.

### CAN-03 — Oilseed 50 lb/bu test weight ignored; grain fallback used

- **Where:** `src/farmbench/engine/crop-quality.ts#grainTestWeightBand:864-883` filters `profiles.find(c => c.crop_id === cropId && c.handling_class === 'grain')`. Canola's profile is `handling_class: 'oilseed'` (`catalog/data/grain-handling.json:139`), so `published` is undefined and the helper uses `FALLBACK_GRAIN_TEST_WEIGHT_LB = 56` (`:850`), producing 54–60 lb/bu instead of the catalog's 50 (`core/units.ts:35`). `crop-completion.ts:1151-1181` stores that fallback and grades with it.
- **Why High:** the prompt asks that the oilseed (not grain) grading path be used and the 50 lb/bu basis drive moisture/grade; canola is graded as if it were a 56 lb grain, inflating grade and price.
- **Fix:** change `grainTestWeightBand` to accept both `grain` and `oilseed` handling classes (or add an oilseed-specific band helper) so `canola.json`/`grain-handling.json` 50 lb/bu is used, and pass the real minimum to `harvestGrade`.
- **Positive regression:** a healthy canola lot stores a ~50 lb/bu test weight and grades from the oilseed band.
- **Negative regression:** a low-quality canola lot falls into `light test weight`/lower grade and earns less cash than a No. 1 lot.

### CAN-04 — Crusting/replant is cosmetic for canola

- **Where:** `timing-curves.ts#REPLANT_TRIGGERS:397-408` has only corn and soybean; `crop-zones.ts:1289-1304` sets `replantTarget = stand.targetPlantsPerAcre ?? replantTargetForCrop(cropId)`, and canola has neither, so `priorEmerged` is undefined and `crustEmergenceFactor = 1`; `agronomy.ts:1096` multiplies physical quality by that inert factor. `observability.ts:1315,1343` returns `cropId:null` for canola in `get_replant_advice`. Crust loss is still *published* (`agronomy.ts:1256-1259`) but not applied.
- **Why High:** the prompt calls crusting "especially damaging to 5.5 lb/ac small seed" and requires a live `replantTriggered`/replant work order. For canola the mechanic is a notice/telemetry only — the defining small-seed risk has no effect.
- **Fix:** publish a canola target population from `seedPopulationForCrop` (5.5 lb/ac × 110,000 seeds/lb × 0.65 final stand) into `CropStand.targetPlantsPerAcre` at planting (`crop-completion.ts:640-669`), add canola thresholds to `REPLANT_TRIGGERS`, and let `crop-zones.ts:1305-1313` emit `replantRecommended` for canola so the existing replant work order path binds seed/labour/machine.
- **Positive regression:** a crusted, thin canola stand recommends replant and a bound replant order creates a new stand with a real seed cost.
- **Negative regression:** with the target population present, a >25 mm/48 h rain on loam lowers `crustEmergenceFactor` and `physicalQuality` for canola, and `replantRecommended` fires only inside the window.

---

## Medium

### CAN-05 — 0.65 final-stand fraction never reaches realised yield

- **Where:** `catalog/data/crops/canola.json:39` publishes `typical_final_stand_fraction: 0.65`; `seed-populations.ts#seedPopulationForCrop:231-232` uses it only for a reported population band (read via `tools/registry/w3-read-tools.ts:94,336`). Planting settlement uses `populationFactor = min(1, seedUnits/(5.5×acres))` (`crop-completion.ts:467-470,584`; `registry-work-order-planting.ts:644`), so 5.5 lb/ac yields factor 1 and `yieldPotential` keeps the full 60 bu/ac ceiling.
- **Fix:** apply the catalog stand fraction in `applyPlantCompletion` so `populationFactor` for canola is `min(1, seedUnits/(rate×acres)) × crop.planting.typical_final_stand_fraction` (or feed it into `seedQuality`), and document the 0.65 in `get_crop_guide`.
- **Positive regression:** planting exactly 5.5 lb/ac produces the 0.65-adjusted yield potential; over-seeding toward the band maximum raises it.
- **Negative regression:** under-seeded canola produces strictly lower lot quantity than the catalog ceiling, and no configuration yields a 0.85/0.9 default stand.

### CAN-06 — Flowering heat not applied to canola

- **Where:** `crop-zones.ts#floweringHeatGroup:1192-1214` returns a rule only for corn/corn_early, soybean and small grains; canola → `undefined`. `agronomy.ts:1116-1132` therefore never computes `floweringHeatFactor`/`floweringHotDays` heat loss and the heat-kill branch at `:1211-1221` never fires for canola. The advertised `floweringHeatYieldFactor` (`timing-curves.ts:476`) is live but unreachable for this crop.
- **Fix:** add canola to `floweringHeatGroup` with a canola rule in `FLOWERING_HEAT_RULES` (`timing-curves.ts:451`) and a `canola` stage name matching the stand stage emitted by `stageForGdd` (`'flowering'`), then verify `agronomy.ts:1126` consumes it.
- **Positive regression:** five hot flowering days cut canola `cumulativeQuality` and realised yield by the published per-day band.
- **Negative regression:** the same hot spell outside flowering leaves canola yield unchanged.

### CAN-07 — No canola named varieties

- **Where:** `engine/varieties.ts#varietiesForCrop:100-102` filters a hard-coded `VARIETIES` table containing only corn/soybean/winter_wheat; `catalog/data/varieties/varieties.json` has corn/soybean/potato/alfalfa. Canola falls back to catalog GDD 1100 with no `varietyId` option.
- **Fix:** add spring-canola variety rows (full-season vs early/cool traits) to the variety catalog/table with `gddToMaturity ≈ 1100` so `varietiesForCrop('canola')` is non-empty and `rankVarieties` works.
- **Positive regression:** an agent can select a canola variety and see a `yieldPotentialFactor`/cold-tolerance tradeoff at planting.
- **Negative regression:** an unknown variety id is rejected by `resolveVarietyTraits` and does not change stand GDD.

### CAN-08 — `predictedFloweringDayFor` publishes a miscalibrated flowering date

- **Where:** `phenology.ts#predictedFloweringDayFor:13-33` returns `plantingDay + round(gddTarget / CALIBRATED_DAILY_GDD)` (1100/12 ≈ 92 days), but `stageForGdd:290-291` defines flowering at 0.5–0.7 of target (~46–64 days). Pollination offers correctly project 0.5–0.7 of target (`registry-apiary-contracts.ts:78-83`). The published date is near maturity, not bloom.
- **Fix:** compute the projection from the flowering fraction of the GDD target (e.g. `0.6 × gddTarget / dailyGdd`) or read a published flowering GDD from the catalog, and add a band test against `stageForGdd`.
- **Positive regression:** on the published day the stand is actually in `stage:'flowering'`.
- **Negative regression:** the published day is not the mature stage and stays inside the 0.5–0.7 flowering band across seeds.

### CAN-09 — Decision-critical canola signals missing from discovery/status

- **Where:** `get_crop_guide` (`observability.ts:774-878`) publishes only `gddTarget` and generic stages for canola — not the planting/harvest windows, 5.5 lb/ac rate, 0.65 stand, 1,050¢ price or `fs25_boosted` flag. `get_field_status` (`observability.ts:250-329`) publishes no pollination status/enabling tool. Catalog flags `pollination_dependent`/`storage_sensitive` have no live engine reader (`catalog/loader.ts:422-426` only cross-checks them).
- **Fix:** extend `getCropGuide` to read the catalog crop definition (window, seed rate, stand fraction, price, flags) and add a `pollinationStatus`/`nextEnablingTool` field to `getFieldStatus` derived from `pollinationSensitivity`, active contracts and `effectiveHives`.
- **Positive regression:** an agent can read all canola planning facts from one guide and see an unmet hive opportunity on field status.
- **Negative regression:** with no hives and no contract, status honestly reports the pollination gap rather than omitting it.

### CAN-10 — Canola confined to `spot_elevator`

- **Where:** `catalog/data/markets/markets.json:8-101` lists canola only under `spot_elevator`; `coop_contract`, `direct_local`, `direct_csa` and `food_hub` crop lists exclude it, and `market-channels.ts:351-362` rejects unsupported crops. The prompt expects a co-op contract, direct_csa and food_hub alongside spot and the specialty oil channel.
- **Fix:** add `canola` to the intended channel `crop_ids` in `markets.json` and confirm `market-channels.ts` standing/capacity/certification gates apply unchanged.
- **Positive regression:** a graded canola lot sells through a named co-op or food-hub channel with the published premium and labour cost.
- **Negative regression:** a channel without canola in its `crop_ids` still rejects canola with `channel does not accept this crop`.

### CAN-11 — `nitrogenStressFactor` has no live caller

- **Where:** `yield.ts#nitrogenStressFactor:97` and alias `nitrogenStress:177` are never called in `src/`; N stress actually flows through `soil.nutrientSufficiency` in `applyCropNutrientUptake:234` → `nutrientQuality` (`agronomy.ts:1302`).
- **Fix:** either wire the helper into the nutrient-quality settlement where a supply ratio is available, or remove it from the advertised surface and document `nutrientSufficiency` as the authoritative N-stress channel.
- **Positive regression:** a low-N canola stand shows a lower `nutrientQuality` and lower yield.
- **Negative regression:** an N-sufficient stand keeps `nutrientQuality = 1` and no hidden helper changes yield twice.

### CAN-12 — Catalog planting/harvest windows are validated but never consumed

- **Where:** `canola.json:11-31,45-58`; `catalog/crops.ts#cropCalendarWindow:178` and `#withinPlantingWindow:191` have no production callers. Settlement uses `PLANTING_SLOPES.canola.optimalDay = 115` (Jan-basis ≈ Apr 25, `timing-curves.ts:71-76`) rather than the catalog optimum Apr 1–15. `plantingWindowsForCrop` (`tools/work-order-planning.ts:146`) publishes the legacy-slope window, not the catalog window.
- **Fix:** have `plantingWindowsForCrop`/planting settlement read `findCropDefinition(...).planting.window` and `optimal_window` via `cropCalendarWindow`, and align `PLANTING_SLOPES.canola.optimalDay` with the catalog optimum (or remove the duplicate source of truth).
- **Positive regression:** the published window matches Mar 15–Apr 15 (run days 15–46) and the optimum Apr 1–15 (run days 32–46).
- **Negative regression:** a planting day outside the catalog window is not presented as in-window by any tool.

### CAN-13 — Prevented-planting claim refuses canola

- **Where:** `tools/registry/insurance.ts:285-288` returns `UNSUPPORTED_CROP` unless `cropId` is in `RMA_CROP_PROFILES`; canola has no RMA profile (`insurance-engine.ts:3`, `calibrated-finance.ts#RMA_CROP_PROFILES`). Canola's final-planting day 140 exists only in `NON_RMA_FINAL_PLANTING_DAYS` (`timing-curves.ts:728`), so coverage-void logic runs but no indemnity tool can pay.
- **Fix:** add a canola RMA profile (final day 140, prevented-planting factor, harvest price) or add a documented non-RMA prevented-planting path keyed on `FINAL_PLANTING_DAYS.canola` with an engine-derived indemnity.
- **Positive regression:** a filed, event-linked canola acreage report inside day 140 settles an indemnity once through the ledger.
- **Negative regression:** a claim without an acreage report or linked event is rejected with a specific code and moves no cash.

### CAN-14 — `lodgingLossFactor` has no production caller

- **Where:** `timing-curves.ts#lodgingLossFactor:514` is referenced only by `validity/metamorphic.ts:120`; harvest uses `lodgingStressFactor` (`agronomy.ts:1077`). Canola has a lodging susceptibility entry (`yield.ts:346`) but the advertised harvest-time helper is unwired.
- **Fix:** fold `lodgingLossFactor` into the harvest loss path where lodging percentage is known, or drop it from the canola trace and cite `lodgingStressFactor` as the live helper.
- **Positive regression:** a lodged canola stand shows lower realised yield/lot quantity.
- **Negative regression:** an upright stand receives no lodging loss.

### CAN-15 — `siloHeatingLossBu` and `withWetHoldingClockAtHarvest` are unwired duplicates

- **Where:** `storage-logistics.ts#siloHeatingLossBu:527` is only re-exported via `public/engine.ts:824`; `drying.ts#withWetHoldingClockAtHarvest:642` has no callers (the live stamp is `wetHoldingClockAtHarvest` in `registry/storage.ts:1288`). Night loss actually flows through `grainNightShrinkLoss:236`.
- **Fix:** consolidate the duplicate helpers into the Night shrink path or remove them from the advertised canola trace; keep one source of truth for wet-bin loss.
- **Positive regression:** a wet canola bin's silo-heating loss is reflected once in nightly shrink.
- **Negative regression:** the same lot is not double-charged by both the helper and Night shrink.

### CAN-16 — No canola failed-output diversion beyond drying

- **Where:** feed/failed-lot fallback is implemented only for the malting-barley claim (`markets-specialty.ts:1211-1272`, `specialty-contracts.ts#failedLotPriceCents:293`); canola has no specialty programme (CAN-02) and is not contract-gated (`timing-curves.ts#CONTRACT_GATED_CROPS:798`), so `CONTRACT_FALLBACK_FACTOR=0.8` never applies to it. No crush/feed/manure diversion tool for canola exists.
- **Fix:** add a canola oil/feed diversion outlet (or a documented `failedLotPriceCents` path using a state-derived commodity price) for lots rejected at the elevator or failing IP identity, with the same sale-gate checks.
- **Positive regression:** a rejected canola lot can be diverted at a published haircut and posts real cash.
- **Negative regression:** a lot that fails all gates produces no cash and keeps its inventory/lot id.

### CAN-17 — Wet canola between 10% and 13% incurs no elevator drying fee or shrink

- **Where:** `grain-handling.json:148-149` sets `elevator_drying_fee_cents_per_bu_per_point: null` and `elevator_shrink_pct_per_moisture_point: null` for canola; `elevator.ts#elevatorDryingFeeCents:175` and `#elevatorScaleShrink:217` return zero for null rates. `market-system.ts:1073-1093` and `markets-tool-sell-spot.ts:328-376` therefore charge nothing above the 10% drying gate until the 13% rejection gate.
- **Fix:** publish provisional canola drying-fee and shrink bands in `grain-handling.json` (or apply `drying.ts#estimateDrying` cost at sale) so early-harvest moisture is priced before rejection.
- **Positive regression:** an 11–12% moisture canola lot pays a drying fee and scale shrink at sale.
- **Negative regression:** an 8–9% lot pays neither; a >13% lot is still rejected with the `dry_batch` enabling tool.

### CAN-18 — Stone/harvester-damage path excludes canola

- **Where:** `soil-grading.ts#STONE_SENSITIVE_CROPS:173-176` lists only potato and sugar_beet, so `stoneQualityFactor:162` gives canola sensitivity 1 and `crop-completion.ts:915,1305` skips stone dockage and the harvester damage roll entirely.
- **Fix:** add canola to the stone-sensitive set with an oilseed-specific multiplier (small seed + stony ground → cracked seed/loss), or document a separate canola stone-loss band.
- **Positive regression:** a high-stone-load canola field lowers `gradingFactor`/lot grade and can trigger the damage posting.
- **Negative regression:** stone-free fields pay no stone penalty.

---

## Evidence and limits

- Every finding above is `source-verified` from current `src/`; none relies on a prior audit for status.
- No `bun test`, full check chain, dispatcher probe or live provider was run; the whole-farm reference result is a `committed-artifact` from `README.md:3`/`CHANGELOG.md:5`, not canola-specific evidence and not re-verified here.
- Fixes are proposals only; source, tests, catalogs, config and `lat.md/` were not modified during this audit.
