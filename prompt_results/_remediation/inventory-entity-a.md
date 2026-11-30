# OPEN findings remediation inventory — entity readiness, set A (EC)

Scope: 45 result folders under `prompt_results/entity-readiness/` — crops 18, animals 10, automation 9, energy 4, beneficials 4. (The task brief says "75 folders", but the five explicit globs contain 45; all 45 were processed.)

- Raw OPEN findings extracted (resolved / now-fixed / re-verified / not-a-finding / evidence-chain sections excluded): **94** across **45** folders (crops 45, animals 38, automation 1, energy 6, beneficials 4).
- Unique root-cause clusters after aggressive dedup: **44**.
- CONFIRMED-OPEN clusters: **43**. ALREADY-FIXED clusters: **1**. NEEDS-VERIFICATION clusters: **0**.
- All documents in each folder were scanned: `README.md`, `findings-and-fixes.md`, `verification.md` and every `stage-*.md`. The stage/verification docs explicitly defer to `findings-and-fixes.md` ("No finding remains open for this stage"; the renewed status in `findings-and-fixes.md` supersedes earlier sections), and each README's verdict-basis table was cross-checked against the extracted IDs — counts match exactly. No additional open finding was found outside `findings-and-fixes.md`.

Status legend: CONFIRMED-OPEN = cited symbol/value present in current `src/` as described and fix not applied; ALREADY-FIXED = current source already implements the report's proposed fix; NEEDS-VERIFICATION = could not be verified from source this pass. DOC-ONLY = the report's fix is to correct a prompt/document (no engine change), called out explicitly in Recommendation.

## Recurring root-cause clusters

| Rank | Root cause (cluster) | Raw findings | Folders | Status |
| --- | --- | ---: | ---: | --- |
| 1 | EC-010 No authorised fixed-seed dispatcher probe for a source-live mechanic (verification limit) | 11 | 11 | CONFIRMED-OPEN |
| 2 | EC-012 Prompt/doc cites stale symbol path or wrong owner | 9 | 9 | CONFIRMED-OPEN (DOC-ONLY) |
| 3 | EC-014 Published numeric contract disagrees with the current source constant | 8 | 8 | CONFIRMED-OPEN |
| 4 | EC-013 Doc cites a stale literal instead of the live catalog/state-derived authority | 7 | 7 | CONFIRMED-OPEN (DOC-ONLY) |
| 5 | EC-009 Missing pre-purchase / pre-establishment brief with risks + enabling tools | 5 | 5 | CONFIRMED-OPEN |
| 6 | EC-001 Published magnitudes carry `confidence: low` provenance but are presented as calibrated | 4 | 4 | CONFIRMED-OPEN |
| 7 | EC-008 Non-RMA planting deadline (or provisional RMA alias) mischaracterised in docs | 3 | 3 | CONFIRMED-OPEN |
| 8 | EC-002 `harvestGrade` hardcoded 58 makes the top grade unreachable for low test-weight bands | 3 | 3 | CONFIRMED-OPEN |
| 9 | EC-006 No purchasable `beneficial:` catalog product; beneficial release is cash-only | 3 | 3 | CONFIRMED-OPEN |
| 10 | EC-003 / EC-005 / EC-011 / EC-036 — four 2-finding clusters (contract gate soft, cooling gate soft, helper with no live caller, missing species-specific model) | 2 each | 2 each | CONFIRMED-OPEN |

Source files needing change (highest leverage first): `engine/timing-curves.ts`, `engine/crop-quality.ts`, `engine/harvest.ts`, `engine/market-sale-paths.ts`, `engine/crop-completion.ts`, `engine/beneficials.ts`, `engine/diversified-enterprises.ts`, `engine/scoring.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `engine/livestock-ration.ts`, `engine/livestock-sale-gate.ts`, `engine/livestock-growth.ts`, `engine/water-operations.ts`, `tools/registry/field-work.ts`, `tools/registry/logistics.ts`, `tools/registry/diversification.ts`, `tools/registry/livestock-sales.ts`, `tools/registry/observability.ts`, `catalog/data/products*`, plus `prompts/plan-prompt/*` and `lat.md/*` for the DOC-ONLY items.

## Findings

### EC-001 — [CR-08] Published magnitudes carry `confidence: low` provenance (Low)
- Status: CONFIRMED-OPEN — `confidence: "low"` present in all four cited catalog JSONs; no evidence `get_crop_guide` surfaces the provenance band.
- Source: `catalog/data/crops/corn.json:73-102`; `catalog/data/crops/corn_early.json:73-102`; `catalog/data/crops/soybean.json:78-105`; `catalog/data/crops/winter_wheat.json:73-100`; `tools/registry/observability.ts#get_crop_guide`
- Report fix: "Keep provenance surfaced in `get_crop_guide`; do not present these magnitudes as calibrated local measurements."
- Recommendation: DOC-ONLY — make `get_crop_guide` emit the catalog `confidence`/provenance band alongside each GDD, calendar, seeding and price magnitude; no engine/value change (the catalog data is already correct).
- Also seen in: crops/corn-early (CE-05); crops/soybean (SB-03); crops/winter-wheat (WW-04)

### EC-002 — [F-OAT-03] US No.1 top grade unreachable for low test-weight bands (Medium)
- Status: CONFIRMED-OPEN — `harvest.ts:188` still hardcodes `testWeightLbPerBu >= 58` for `'US No. 1'`.
- Source: `engine/harvest.ts#harvestGrade:188`; `engine/crop-quality.ts#grainTestWeightBand` (oats 30-32, sorghum 56, sunflower 28-32 lb/bu)
- Report fix: "Give the low-test-weight band its own top-grade ladder or normalise the realised test weight in `crop-quality.ts#grainTestWeightBand` / `harvest.ts#harvestGrade`."
- Recommendation: Replace the literal `58` with a per-crop published top-grade floor read from `grainTestWeightBand` (band max for oats 32, sorghum 56, sunflower 32), preserving the below-floor `'light test weight'` dock.
- Also seen in: crops/sorghum (F-SOR-02); crops/sunflower (F-SUN-03)

### EC-003 — [F-POT-01] `CONTRACT_GATED_CROPS` is a price fallback, not a hard no-sale gate (High)
- Status: CONFIRMED-OPEN — `timing-curves.ts:1037` aliases `CONTRACT_DISCOUNTED_CROPS`; `contractSettlementMode:1048` returns `'spot_fallback'` with the explicit "no hard no-sale gate" comment.
- Source: `engine/timing-curves.ts#CONTRACT_GATED_CROPS:1037`, `#CONTRACT_DISCOUNTED_CROPS:1012`, `#contractSettlementMode:1048-1053`
- Report fix: "Add a fail-closed sale gate keyed to signed-buyer state, or correct the prompt to priced-fallback semantics."
- Recommendation: Add a fail-closed `NO_CONTRACT` refusal in `market-sale-paths.ts#settledLotPriceCents` keyed to persisted signed-buyer state for potato/pumpkin, OR DOC-ONLY declare priced-fallback semantics in the prompt and `lat.md/events-markets.md`.
- Also seen in: crops/pumpkin (F-PUMP-02)

### EC-004 — [F-BAR-04] Straw byproduct recognises `other_income` in the bale path (High)
- Status: CONFIRMED-OPEN — `crop-completion-harvest.ts:310-320` creates an inventory-only `straw-bedding` lot, but `bale_straw` still posts an `other_income` credit at `crop-operations.ts:1787-1803`.
- Source: `engine/crop-operations.ts#applyFieldOperationCompletion:1787-1803`; `engine/crop-completion-harvest.ts:310-320`
- Report fix: "Defer `other_income` to a straw sale in `crop-operations.ts:1787-1803`; keep inventory-only at creation and add a double-count guard in `settledLotPriceCents`."
- Recommendation: Remove the `other_income` posting from the `bale_straw` completion so baling is inventory-only, and add a double-count guard in `market-sale-paths.ts#settledLotPriceCents` keyed on the lot's income-posted stamp; book income only on the straw sale.
- Also seen in: crops/oats (F-OAT-01)

### EC-005 — [CF-01] Cooler asset exists but no hard cooling gate at cutting (Medium)
- Status: CONFIRMED-OPEN — `crop-completion.ts#applyFlowerHarvestCompletion:1295-1310` calls `flowerCoolingGate` only to stamp holding conditions; a no-cooler lot falls back to `NO_COOLER_TEMPERATURE_C`/`NO_COOLER_RH_PCT` and is still minted. `COOLING_REQUIRED_CODE` exists in `infrastructure-assets.ts` but is not used by the harvest completion.
- Source: `engine/crop-completion.ts#applyFlowerHarvestCompletion:1218,1295-1310`; `engine/infrastructure-assets.ts#flowerCoolingGate`, `#COOLING_REQUIRED_CODE:274`; `engine/flower-quality.ts#NO_COOLER_TEMPERATURE_C:144`
- Report fix: "Return `COOLING_REQUIRED` with an enabling tool in `crop-completion.ts#applyFlowerHarvestCompletion` unless a persisted serviceable cooler is bound."
- Recommendation: Before minting a cut lot, require a persisted serviceable cooler binding in `applyFlowerHarvestCompletion`; return `COOLING_REQUIRED` with enabling tool `hold_flowers` and leave the stand unharvested.
- Also seen in: crops/ornamental-sunflower (OS-01)

### EC-006 — [BEN-02] No purchasable `beneficial:` catalog product; release is cash-only (Medium)
- Status: CONFIRMED-OPEN — source-wide search finds zero `beneficial:` product rows in `catalog/`; `beneficialInputProductId` builds the id but no lot can be bought.
- Source: `engine/beneficials.ts#beneficialInputProductId:72-74`, `#releaseBeneficials:144-160`; `tools/registry/field-work.ts#release_beneficials:1457-1484`; `catalog/data/products*`
- Report fix: "Add purchasable `beneficial:<id>` rows to `src/farmbench/catalog/data/products*` and expose them through `buy_input`, or document the cash-only path as the only supported one."
- Recommendation: Add `beneficial:lacewing`, `beneficial:lady_beetle`, `beneficial:parasitic_wasp`, `beneficial:predatory_mite` product rows with catalog prices so `buy_input` can mint a lot consumed by `releaseBeneficials`; otherwise DOC-ONLY declare cash-only as the supported path.
- Also seen in: beneficials/parasitic-wasp (BEN-02); beneficials/predatory-mite (BEN-02)

### EC-007 — [SO-03] Stale symbol paths and visibility in energy prompts (Low)
- Status: CONFIRMED-OPEN — `ENERGY_CONTRACTED_FLOOR_SHARE` is exported (`diversified-enterprises.ts:105`); `solarMjToday` is computed in `observe-views.ts`, not `observe.ts`.
- Source: `engine/diversified-enterprises.ts#ENERGY_CONTRACTED_FLOOR_SHARE:105`, `#ENERGY_REVENUE_CENTS_PER_KWH:103`; `engine/observe-views.ts#solarMjToday:1620`; `engine/observe.ts:835`
- Report fix: "Update the prompt symbol table to `observe-views.ts#solarMjToday` and describe `ENERGY_CONTRACTED_FLOOR_SHARE` as exported-but-not-callable from tools."
- Recommendation: DOC-ONLY — correct the prompt/lat symbol table to `observe-views.ts#solarMjToday`, mark `ENERGY_CONTRACTED_FLOOR_SHARE` exported-but-not-tool-callable and `ENERGY_REVENUE_CENTS_PER_KWH` private; refresh drifted line numbers.
- Also seen in: energy/wind-turbine (WI-03)

### EC-008 — [AF-03] Non-RMA planting deadline / provisional RMA alias mischaracterised (Low)
- Status: CONFIRMED-OPEN — `NON_RMA_FINAL_PLANTING_DAYS` contains alfalfa:250 and sugar_beet:130; `RMA_CROP_PROFILES.corn_early` exists with `finalPlantingDay:155` and is merged into `FINAL_PLANTING_DAYS`.
- Source: `engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS:927,935`, `#FINAL_PLANTING_DAYS:952-961`; `engine/calibrated-finance.ts#RMA_CROP_PROFILES.corn_early:148-155`
- Report fix: "Document day 250 as advisory or add a calibrated alfalfa RMA profile"; CE-03: "Update the design/prompt text to 'provisional RMA alias profile', or remove the alias if non-RMA is intended."
- Recommendation: DOC-ONLY — label alfalfa day 250 and sugar-beet day 130 as advisory non-RMA deadlines, and describe `corn_early` as a provisional RMA alias profile resolving prevented-planting coverage against day 155.
- Also seen in: crops/corn-early (CE-03); crops/sugar-beet (SB-04)

### EC-009 — [DC-05] Missing pre-purchase / pre-establishment brief with risks and enabling tools (Medium)
- Status: CONFIRMED-OPEN — buy-side tools expose only generic housing/capacity; facility/THI/pen, worst-siting and spray-adjacency risks surface only after acquisition.
- Source: `tools/livestock/registry-livestock-sales.ts#buyLivestock`; `tools/registry/livestock.ts#get_livestock_guide`/`#get_herd_status`; `engine/animal-enterprises.ts#facility capacities`; `apiaryAlerts` (honey bees)
- Report fix (representative): "Extend the `buy_livestock` brief for `dairy_cow` with tank-temp and stall-density risks and enabling tools."
- Recommendation: Add a pre-purchase risk block to the `buy_livestock`/`get_livestock_guide` brief for dairy (tank temp, stall density), feedlot (facility id, `isCfo`, capacity, seeded THI band, pen condition), sheep (overstocking, continuous grazing, heat), swine (well/neighbour/crop setbacks) and bees (spray adjacency, mowed strips) with named enabling tools.
- Also seen in: animals/feedlot-cattle (FF-F2); animals/honey-bees (HB-04); animals/sheep (SH-04); animals/swine (SW-04)

### EC-010 — [F-CAN-04] No authorised fixed-seed dispatcher probe for a source-live mechanic (Low)
- Status: CONFIRMED-OPEN — all reports state no fixed-seed probe was run; the mechanics are source-live but unconfirmed at runtime (verification limit, not proven engine defect).
- Source: `engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY.fs25_boosted:512`; `engine/crop-completion-harvest.ts#canonicalPollinationFactor:1026`; `engine/livestock-growth.ts`, `engine/species-husbandry.ts`, `engine/livestock-tick-helpers.ts`, `engine/harvest.ts` (per-report symbols)
- Report fix (representative): "Run an authorised fixed-seed playthrough and assert the paid-hive ROI outcome."
- Recommendation: Add one authorised `--seed 1` dispatcher regression per domain asserting the cited outcome (paid-hive ROI, hot/wet bin regrade, generic-planter refusal + plow requirement, chilling regrade, maturity, pounds×cents cash, in-run calving, assisted-vs-unassisted dystocia, pasture/barn manure rows, no grow-out revenue, prime-vs-standard cash). No source fix claimed by the reports.
- Also seen in: crops/dry-bean (F-BEAN-04); crops/potato (F-POT-04); crops/pumpkin (F-PUMP-04); crops/sorghum (F-SOR-03); crops/sunflower (F-SUN-04); animals/beef-cow-calf (C-F2, C-F3, C-F5); animals/broiler (B-F1); animals/feedlot-cattle (FF-F5)

### EC-011 — [DC-07] Exported helper with no live caller (advisory only) (Low)
- Status: CONFIRMED-OPEN — `headWeightedTankTempC` occurs only at its definition; `survivorsAfterDays` only at its definition plus a re-export.
- Source: `engine/dairy-operations.ts#headWeightedTankTempC:262`; `engine/calibrated-livestock.ts#survivorsAfterDays:125`; `engine/livestock.ts:8` (re-export)
- Report fix (representative): "Add a live caller in the bulk-tank observation/settlement path, or keep it explicitly advisory in docs."
- Recommendation: Wire `headWeightedTankTempC` into the bulk-tank observation/settlement readout and `survivorsAfterDays` into a cohort readout, OR DOC-ONLY label both explicitly advisory and never credit deaths from the projection.
- Also seen in: animals/layer-hen (L-F4)

### EC-012 — [F-BAR-01] Prompt/doc cites stale symbol path or wrong owner (Low)
- Status: CONFIRMED-OPEN — `barleyProteinPctFromNitrogen` is owned by `crop-nutrients.ts:132`, cited symbol paths in energy/animal packs do not resolve to the current owners, and guardian bee/sheep ids are absent from the cited tables.
- Source: `engine/crop-nutrients.ts#barleyProteinPctFromNitrogen:132`; `engine/crop-completion.ts#applyFlowerHarvestCompletion:1218`; `engine/state/invariants-livestock.ts#assertApiaryContracts`; `engine/species-husbandry.ts#SPECIES_CHORES.walk_guardian_dogs:144`; `engine/care.ts#CARE_TASK_SPECS:54`; `engine/animal-enterprises.ts`
- Report fix (representative): "Update the citation; no code fix needed."
- Recommendation: DOC-ONLY — repoint each prompt/lat symbol table to the current owner (crop-nutrients, `applyFlowerHarvestCompletion`, `invariants-livestock`, `SPECIES_CHORES`, public root-holding wrappers) and document alias behaviour/id mappings; no engine change.
- Also seen in: crops/cut-flowers (CF-03); crops/sugar-beet (SB-02); animals/feedlot-cattle (FF-F1); animals/fish-pond (FP-03); animals/guardian-dog (GD-02); animals/honey-bees (HB-02); animals/sheep (SH-06); animals/swine (SW-02)

### EC-013 — [DC-04] Doc cites a stale literal instead of the live catalog/state-derived authority (Low)
- Status: CONFIRMED-OPEN — `genetics.json` uses `milk_lb/fat_lb/protein_lb`; the brief uses bare `milk/fat/protein`. `WOOL_CENTS_PER_LB = 113`, `CULL_PRODUCT_BY_SPECIES` and `WEAN_MIN_WEIGHT_SHARE = 0.35` are live, while the docs cite 42¢/lb, 25 units/day, 180¢/lb, 1.8 kg, 11%/grade A and 7 kg respectively.
- Source: `catalog/data/genetics/genetics.json:5-10`; `engine/dairy-operations.ts#milkSettlementMultiplier`; `catalog/data/animals/animals.json#daily_product_units_per_head:25`; `engine/livestock-growth.ts#SPECIES_GROWTH_CURVES.layer:127-128`, `#WEAN_MIN_WEIGHT_SHARE:239`; `engine/animal-enterprises.ts#WOOL_CENTS_PER_LB:26`
- Report fix (representative): "Document the `_lb` units; add a unit-normalization note."
- Recommendation: DOC-ONLY — replace each stale literal in the brief/lat with a citation of the live symbol and state the published unit/normalization; do not change engine values or regenerate goldens.
- Also seen in: animals/dairy-cow (DC-06); crops/pumpkin (F-PUMP-03); animals/layer-hen (L-F3); animals/sheep (SH-05, SH-07); animals/swine (SW-05)

### EC-014 — [AF-01] Published numeric contract disagrees with the current source constant (Medium)
- Status: CONFIRMED-OPEN — `alfalfaStandAgeFactor` still uses `0.12`; catalog alfalfa `base_price` is 15000; `cover_mix.json#gdd.base_c = 0` vs `PLANTING_SLOPES.cover_mix.minSoilTempC = 4`; pumpkin `minSoilTempC = 12`; `WATER_STRESS_KY.dry_bean` key is `pod_fill` vs catalog `'pod set'`.
- Source: `engine/crop-quality.ts#alfalfaStandAgeFactor:566-568`; `catalog/data/crops/alfalfa.json:45-47`; `engine/timing-curves.ts#PLANTING_SLOPES.cover_mix/pumpkin:125-131`; `engine/yield.ts#WATER_STRESS_KY.dry_bean:205`; `engine/crop-quality.ts#potatoCureOutcome:125`
- Report fix (representative): "Set the multiplier to 0.08 in `crop-quality.ts#alfalfaStandAgeFactor`, or correct prompt/`lat.md` to 12%; preserve the 0.65 floor."
- Recommendation: For each pair, pick one authority: either change the code constant to the published value (alfalfa 0.08, cover-mix/corn-early GDD delta bands) or DOC-ONLY correct the prompt/plan to the live value (alfalfa 15000c/t, 4 C/0 C distinction, 12 C pumpkin, 9-12.5% malting band, −175 GDD/−3 RM). Align the `pod_fill` Ky key with `'pod set'`.
- Also seen in: crops/alfalfa (AF-02); crops/barley (F-BAR-03); crops/corn-early (CE-04); crops/cover-mix (CM-02); crops/dry-bean (F-BEAN-02); crops/potato (F-POT-02); crops/pumpkin (F-PUMP-01)

### EC-015 — [AF-04] Wet-bale hard rejection only in the optional forage seam (Medium)
- Status: CONFIRMED-OPEN — `forage.ts#WET_BALING_SEVERE_MOISTURE_PCT:118` rejects ≥22% moisture in `baleForage`, but the default hay harvest path has no `WET_BALING_REJECTED` code anywhere in source.
- Source: `engine/forage.ts#WET_BALING_SEVERE_MOISTURE_PCT:118`, `#baleForage:647-648`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`
- Report fix: "In `crop-completion.ts#applyCropWorkOrderCompletion` reject a persisted >22% hay lot with `WET_BALING_REJECTED` and an enabling conditioning tool, or document the forage seam as the only gate."
- Recommendation: Add the `WET_BALING_REJECTED` refusal in `applyCropWorkOrderCompletion` for persisted hay moisture ≥22% with enabling tool `manage_forage`; otherwise DOC-ONLY state the forage seam is the only wet-bale gate.
- Also seen in: none

### EC-016 — [CS-02] Rotation acceptance gives penalty relief only, no absolute legume bonus (Medium)
- Status: CONFIRMED-OPEN — `field-history.ts#rotationAcceptance:107-157` returns `penaltyFactor = max(0.7, 1 - intervalPenalty - consecutivePenalty)`, so soybean-after-corn is neutral 1.0; the +2% credit lives in a separate helper.
- Source: `engine/field-history.ts#rotationAcceptance:107-157`, `#plantingRotationQuality:567-578`; `engine/crop-quality.ts#refinedRotationQualityFactor:614`
- Report fix: "If an absolute bonus is intended, multiply the successor factor by 1.02 in `field-history.ts#plantingRotationQuality` when the immediate predecessor is a legume; otherwise document 'relative relief from penalty'."
- Recommendation: Apply the existing `refinedRotationQualityFactor` +2% credit in `plantingRotationQuality` for a legume predecessor, or DOC-ONLY describe rotation as relative penalty relief.
- Also seen in: none

### EC-017 — [CM-01] Grazing seam domain-gated behind livestock for a no-herd persona (Medium)
- Status: CONFIRMED-OPEN — `tools/registry/intercropping.ts#graze_cover_crop:49-54` sets `available: state.livestock.length > 0` and `prerequisite: 'livestock'`.
- Source: `tools/registry/intercropping.ts#graze_cover_crop:49-54`
- Report fix: "Add a custom-grazing contractor capacity input to `tools/registry/intercropping.ts#graze_cover_crop`, or document termination as the only no-herd seam."
- Recommendation: Add a hired-grazer contractor capacity input so a no-livestock farm can book grazing and still receive manure/biomass effects; otherwise DOC-ONLY declare `terminate_intercrop` the only no-herd closing action.
- Also seen in: none

### EC-018 — [CM-03] Service-credit watermark keyed to field-year, not once-per-crop-year (Medium)
- Status: CONFIRMED-OPEN — `crop-operations.ts#applyCoverTermination:1146` guards the 5,000c/ac credit only by `field.serviceCreditPostedYearIndex !== completedClock.yearIndex`; the history write uses `withFieldHistory`, not the once-per-crop-year variant.
- Source: `engine/crop-operations.ts#applyCoverTermination:1120,1146`; `engine/field-history.ts#withFieldHistoryOncePerCropYear:55`
- Report fix: "Route cover-mix termination through `field-history.ts#withFieldHistoryOncePerCropYear` and key the watermark to the same `(cropId, yearIndex, fieldId)` pair in `crop-operations.ts#applyCoverTermination`."
- Recommendation: Replace the history write and watermark guard in `applyCoverTermination` with the `(cropId, yearIndex, fieldId)` once-per-crop-year guard, leaving one history row and one credit posting per field-year.
- Also seen in: none

### EC-019 — [CM-04] Unsellable `cover_mix` advertised on two market channels (Low)
- Status: CONFIRMED-OPEN — `markets.json:23,77` lists `cover_mix` in `spot_elevator`/`direct_csa` though price/yield are null and `harvest.ts#harvestToInventory` throws `UNSELLABLE_CROP`.
- Source: `catalog/data/markets/markets.json:23,77`; `engine/harvest.ts#harvestToInventory`
- Report fix: "Remove `cover_mix` from sellable channel `crop_ids`, or add an explicit `UNSELLABLE_CROP` refusal keyed on null base price."
- Recommendation: Remove `cover_mix` from both channel `crop_ids` in `markets.json` and add an explicit `UNSELLABLE_CROP` refusal in `market-sale-paths.ts#settledLotPriceCents` keyed on null base price.
- Also seen in: none

### EC-020 — [F-BEAN-03] No specialty programme entry for a contract-gated crop (Medium)
- Status: CONFIRMED-OPEN — `SPECIALTY_PROGRAMME_TERMS` (ids ip_corn, ip_soybean, malting_barley, …, ware_potato, premium_alfalfa, florist) has no `dry_bean` entry, while `CONTRACT_DISCOUNTED_CROPS` and `SPECIALTY_CROP_IDS` include it.
- Source: `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:638-940`; `engine/timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:1012-1037`; `catalog/crops.ts#SPECIALTY_CROP_IDS`
- Report fix: "Add a dry-bean food-grade programme with identity/quality gates and a price spread, or remove `dry_bean` from the contract-gated set."
- Recommendation: Add a `food_grade_dry_bean` programme with identity/quality gates and a price spread to `SPECIALTY_PROGRAMME_TERMS`, or remove `dry_bean` from `CONTRACT_DISCOUNTED_CROPS`.
- Also seen in: none

### EC-021 — [F-POT-03] Hidden `fs25_boosted` pollination multiplier for a root/tuber crop (Medium)
- Status: CONFIRMED-OPEN — `potato.json:71#pollination_effect = 'fs25_boosted'`, `bees.ts:530` maps it, and `canonicalPollinationFactor` is live at harvest, but no potato hive decision is surfaced.
- Source: `catalog/data/crops/potato.json:71`; `engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY:512,530`; `engine/crop-completion-harvest.ts#canonicalPollinationFactor:1026`
- Report fix: "Gate the boost out for root/tuber crops or surface a genuine hive decision; otherwise mark the flag deprecated for potato."
- Recommendation: Remove the `fs25_boosted` mapping for root/tuber crops in `bees.ts` (or gate it behind a hive-placement decision), leaving tuber yield/grade unchanged with no hidden multiplier.
- Also seen in: none

### EC-022 — [OS-03] Per-bunch dried-flower aliases exceed the stated no-processing scope (Low)
- Status: CONFIRMED-OPEN — `value-added-processing.ts:160-186` accepts both flower ids as dried-flower line inputs and converts bunches via `flowerBunchesToPounds`.
- Source: `engine/value-added-processing.ts:160-186`; `engine/flower-quality.ts#flowerBunchesToPounds`
- Report fix: "Clarify the prompt scope to permit the flower-only dried-bunch line, or gate those aliases behind an explicit enterprise."
- Recommendation: DOC-ONLY — update the prompt scope to allow the flower-only dried-bunch line and state that no oilseed bushel/crush/self-heating path is reachable from a `sunflower_flowers` lot.
- Also seen in: none

### EC-023 — [SB-01] Coop/elevator outlet fails to forward `stateDerivedValueFactor` (High)
- Status: CONFIRMED-OPEN — `market-sale-paths.ts:271` allows a state-derived factor >1 only when `stateDerivedValueFactor === true`; sell-spot (`markets-tool-sell-spot.ts:582`) and specialty (`markets-specialty.ts:1319`) pass it, but `logistics.ts:1629-1662` forwards only `settledValueFactor`.
- Source: `engine/market-sale-paths.ts#settledLotPriceCents:267-285`; `tools/registry/logistics.ts:1629-1662`; `tools/registry/markets-tool-sell-spot.ts:582`; `tools/registry/markets-specialty.ts:1319`
- Report fix: "Pass `stateDerivedValueFactor: true` in the `settledLotPriceCents` call at `tools/registry/logistics.ts#...:1629-1662` for persisted sugar-beet value factors, keeping caller prices refused."
- Recommendation: In `logistics.ts`, forward `stateDerivedValueFactor: true` alongside `settledValueFactor` for persisted sugar-beet value factors so a 1.15 factor lifts the coop payable price, while caller price/grade labels stay in `ignoredArgs`.
- Also seen in: none

### EC-024 — [SB-03 sugar-beet] Silent 14-day clamp when a root holding profile is missing (Low)
- Status: CONFIRMED-OPEN — `crop-quality.ts#rootHoldingDays` returns a silent 14-day window for null holding hours; sugar beet has a real 240-720 h profile so the fallback is unreachable for it.
- Source: `engine/crop-quality.ts#rootHoldingDays`
- Report fix: "Emit `UNPUBLISHED_HOLDING_WINDOW` or throw for a root-class crop with no profile."
- Recommendation: Add an explicit `UNPUBLISHED_HOLDING_WINDOW` notice (or throw) in `rootHoldingDays` when a root-class crop has no holding-hours profile, instead of the silent 14-day clamp.
- Also seen in: none

### EC-025 — [WW-01] Winter-wheat harvest window unreachable in a 365-day horizon (Critical)
- Status: CONFIRMED-OPEN — `winter_wheat.json:45-57` sets a Jul 5-20 harvest with `year_offset:1`; `catalog/crops.ts:269-281` shifts the end by `yearOffset*365`, and `registry-work-order-harvest.ts:174-189` compares `absoluteDay` to `365+startDay`, so valid days are ~551-566 while the standard run ends at 365.
- Source: `catalog/data/crops/winter_wheat.json:45-57`; `catalog/crops.ts#cropCalendarWindow:269-281`; `tools/registry-work-order-harvest.ts:174-189`
- Report fix: "Either set `winter_wheat.json#harvest.year_offset` to 0 with an in-season window, or run/require a 730-day horizon for this crop and keep the `registry-work-order-harvest.ts:174-189` ordinal comparison."
- Recommendation: Require a 730-day horizon for winter wheat (keep the ordinal comparison) and publish that requirement in the run config, or set `year_offset:0` with an in-season harvest window; add a regression asserting harvestable day 551-566 in the long horizon and `OUTSIDE_HARVEST_WINDOW` in the 365-day run.
- Also seen in: none

### EC-026 — [C-F4] No pre-sale calf grade exposed (Low)
- Status: CONFIRMED-OPEN — `processorDeliveryAcceptance`/`cullQuoteForHerd` publish a state-derived cull class, but no tool exposes a pre-sale `calfGrade`/`calfQuote`.
- Source: `engine/livestock-processing.ts#processorDeliveryAcceptance`; `engine/livestock-sale-gate.ts#cullQuoteForHerd`; `tools/registry/quotes.ts:415`; `engine/observe.ts#get_herd_status`
- Report fix: "Add a `calfGrade`/`calfQuote` field to `get_herd_status` derived from the same processor inputs, naming the enabling sale tool."
- Recommendation: Derive `calfGrade`/`calfQuote` in `get_herd_status` from the same persisted weight/condition/marbling EPD inputs as `processorDeliveryAcceptance`, and name the enabling sale tool.
- Also seen in: none

### EC-027 — [B-F6] Water restriction is an intake factor, not a hard rejection (Low)
- Status: CONFIRMED-OPEN — `heatIntakeFactor({waterAvailable:false})` subtracts 0.1 and care status penalises missed water; no `WATER_EMPTY` code or enabling water gate exists in feed/water handlers.
- Source: `engine/livestock-husbandry.ts#heatIntakeFactor`; `tools/registry/species-husbandry.ts` feed/water handlers
- Report fix: "Add a specific water-outage code and enabling `manage_water_ops` gate while keeping the intake factor."
- Recommendation: Add a `WATER_EMPTY` non-destructive refusal with enabling tool `manage_water_ops` in the feed/water handlers, keeping the 0.1 intake penalty for partial restriction.
- Also seen in: none

### EC-028 — [B-F3] Phase-boundary drift between planning prose and engine (Medium)
- Status: CONFIRMED-OPEN — `BROILER_PHASES` is 21/42/`finisher` in source; planning prose still says 0-14/14-28/28-63; `currentPhase`/`daysToNextPhase` are not published in herd status.
- Source: `engine/livestock-ration.ts#BROILER_PHASES:112-127`; `engine/livestock-husbandry.ts#evaluateRation#rationSwitchPenalty`; `tools/registry/livestock.ts#get_herd_status`
- Report fix: "Correct the planning prose to 21/42 and add `currentPhase`/`daysToNextPhase` to `get_herd_status`; do not change the engine boundary."
- Recommendation: Add `currentPhase`/`daysToNextPhase` to `get_herd_status` from `BROILER_PHASES` and DOC-ONLY correct the planning prose to 21/42; do not change the engine boundaries.
- Also seen in: none

### EC-029 — [FF-F3] No dedicated mud/cold-pen gain penalty authority (Medium)
- Status: CONFIRMED-OPEN — heat intake and generic wet-cold bedding penalties exist, but no `penConditionGainFactor` appears anywhere in source; `machinery.ts#COLD_WEAR_MULTIPLIER` governs machinery only.
- Source: `engine/livestock-husbandry.ts` (gain path); `engine/machinery.ts#COLD_WEAR_MULTIPLIER`
- Report fix: "Add a state-derived `penConditionGainFactor` in `livestock-husbandry.ts`, consume it in `advanceHerdForTick`, and publish the band in observation."
- Recommendation: Implement `penConditionGainFactor` from persisted pen condition in `livestock-husbandry.ts`, apply it in `advanceHerdForTick` for feedlot herds, and publish the band in `get_herd_status`.
- Also seen in: none

### EC-030 — [FF-F4] No dedicated pen-cleaning care id (Low)
- Status: CONFIRMED-OPEN — `care.ts#CARE_TASK_SPECS` has only a generic `clean` task; no `pen_cleaning` entry exists in `ROUTINE_PROCEDURES` for feedlot.
- Source: `engine/care.ts#CARE_TASK_SPECS:54`; `engine/routine-husbandry.ts#ROUTINE_PROCEDURES`
- Report fix: "Add a priced `pen_cleaning` routine (or species chore) for `feedlot` with a claim-once guard and a due-work alert."
- Recommendation: Add a `pen_cleaning` priced routine for `feedlot` with a claim-once guard and a due-work alert in observation.
- Also seen in: none

### EC-031 — [HB-01] Bee chores charge labour but bind no qualified worker (Medium)
- Status: CONFIRMED-OPEN — `manage_bees` actions post `labor`/`cash`; `extractionLabour` assumes a caller crew; `CARE_TASK_SPECS` has no bee tasks and no `workerAvailable` call appears in bee action paths.
- Source: `tools/livestock/registry-livestock-bees-actions.ts#manage_bees`; `engine/apiary-quality.ts#extractionLabour`; `engine/labor-system.ts#workerAvailable`; `engine/care.ts#CARE_TASK_SPECS`
- Report fix: "Bind `workerAvailable` for bee feed/treat/split/harvest actions against `state.labour`, or document apiary labour as an owner-operated crew with an explicit capacity gate."
- Recommendation: Call `workerAvailable` against `state.labour` for each bee chore, returning `WORKER_UNAVAILABLE` with no cash/lot posting when unstaffed; otherwise DOC-ONLY declare an owner-operated crew with a capacity gate.
- Also seen in: none

### EC-032 — [HB-03] `buy_livestock` bee rejection uses a generic code (Medium)
- Status: CONFIRMED-OPEN — the bee branch at `registry-livestock-sales.ts:1423-1424` returns `VALIDATION_ERROR` with `data.reason` pointing to `manage_bees establish`.
- Source: `tools/livestock/registry-livestock-sales.ts#buyLivestock:1423-1424`
- Report fix: "Add `USE_APIARY_TOOL` as a distinct `code` while keeping the reason."
- Recommendation: Return `USE_APIARY_TOOL` as the machine-readable `code` for `species=bees`, retaining the human-readable reason and leaving real livestock species unaffected.
- Also seen in: none

### EC-033 — [HB-05] Two pollination fee authorities not distinguished in the brief (Medium)
- Status: CONFIRMED-OPEN — `apiary.json#pollination_fee_cents_per_colony = 5000` (documented legacy/superseded) and `calibrated-livestock.ts:327` band 6500-9000 with 7750 midpoint; both are live but the brief does not say which applies at offer vs settlement.
- Source: `catalog/data/apiary/apiary.json:9`; `engine/calibrated-livestock.ts:327`
- Report fix: "Document 5000 as the catalog offer floor and 7750 as the calibrated settlement baseline."
- Recommendation: DOC-ONLY — state in the brief that 5000c is the catalog offer floor and 7750c the calibrated settlement baseline, with no caller fee override accepted.
- Also seen in: none

### EC-034 — [L-F2] Observation daily-output row is catalogue-derived, not live accrual (Medium)
- Status: CONFIRMED-OPEN — `observe-alerts.ts:2311` sets `dailyOutput: enterpriseDailyOutput(herd.speciesId, herd.head)`; live egg accrual comes from `livestock-tick-helpers.ts#productUnitsPerHead` and `collect_eggs`.
- Source: `engine/observe-alerts.ts:2311`; `engine/livestock-depth.ts:428`; `engine/livestock-tick-helpers.ts#productUnitsPerHead`; `engine/species-husbandry.ts#SPECIES_CHORES.collect_eggs`
- Report fix: "In `observe-alerts.ts:2311`, publish `uncollectedEggs`, `layMultiplier` from `poultry.ts#layerProductionFactor`, and the enabling `perform_species_chore action=collect_eggs` id; retain `enterpriseDailyOutput` as a labelled catalogue reference."
- Recommendation: Add `uncollectedEggs`, `layMultiplier` and `collect_eggs` enabling id to the observation row from live accrual, keeping `enterpriseDailyOutput` only as a labelled catalogue reference.
- Also seen in: none

### EC-035 — [SH-01] Sheep-mineral is a substitute, not a required ration line (Medium)
- Status: ALREADY-FIXED — current source sets `SPECIES_RATIONS.sheep.required = ['hay','sheep-mineral']` and `substitutes = ['silage']`, i.e. the report's "add `sheep-mineral` to `required`" fix is already applied.
- Source: `engine/livestock-ration.ts:78-83`; `engine/livestock-nutrition.ts` (copper math)
- Report fix: "Add `sheep-mineral` to `required`, or correct the doc to 'hay is sufficient; sheep-mineral is the copper-safe substitute; cattle mineral-mix is forbidden.'"
- Recommendation: No code change needed — the required-line fix is present; DOC-ONLY update any remaining brief text that says hay alone is complete, and note the shipped source is the authority.
- Also seen in: none

### EC-036 — [GD-04] No dedicated working-dog / pond disease model (Low)
- Status: CONFIRMED-OPEN — health/feed/thermal paths are generic herd seams; no guardian-specific profile, and no pathogen id or treatment tool for ponds exists.
- Source: `engine/animal-enterprises.ts` (fish health/survival); `engine/livestock-health.ts`, `engine/herd-state.ts` (guardian generic paths)
- Report fix (representative): "Document generic behaviour or add a working-dog profile"; FP-04: "Document this or add a pond disease state."
- Recommendation: DOC-ONLY — state that guardian dogs and ponds use generic health/survival seams, or add explicit working-dog and pond-disease profiles with documented state.
- Also seen in: animals/fish-pond (FP-04)

### EC-037 — [GD-05] Redundant legacy control refresh in the guardian walk handler (Low)
- Status: CONFIRMED-OPEN — `perform_species_chore` refreshes `controlId==='guardian_dog'` in `herd.predation.controls`, but `predationRisk` filters those legacy controls out; only `guardianWalk*` stamps matter.
- Source: `engine/species-husbandry.ts#perform_species_chore`; `engine/predation.ts#predationRisk`
- Report fix: "Remove the redundant refresh or reintroduce the control path deliberately; do not keep two silent sources of truth."
- Recommendation: Delete the legacy `guardian_dog` control refresh in `perform_species_chore` so the persisted walk stamp is the single authority for `guardianWalkReduction`.
- Also seen in: none

### EC-038 — [SW-06] No dedicated bought-in quarantine tool with a deadline (Medium)
- Status: CONFIRMED-OPEN — only `herd.disease.quarantined` and inventory-lot quarantine exist; no `quarantine_herd` action writing a bounded `quarantineUntilDay` consumed by `livestockSaleGate`.
- Source: `engine/livestock-health.ts` (quarantined state); `engine/livestock-sale-gate.ts#livestockSaleGate`; `engine/state/invariants.ts#MOVEMENT_RECORD_CAP`
- Report fix: "Add a `quarantine_herd` action setting a bounded deadline consumed by `livestockSaleGate`."
- Recommendation: Add a `quarantine_herd` action writing a bounded `quarantineUntilDay` and have `livestockSaleGate` refuse sales of newly bought herds until that day.
- Also seen in: none

### EC-039 — [RM-02] Robotic-milker effect is a stamp, not a milk-production change (Medium)
- Status: CONFIRMED-OPEN — `automation-effects.ts#autoMilking:237-268` sets `missedMilkings:0`, `lastMilkDay`/`lastMilkYear` and emits `AUTOMATION_MILKING_DONE` stating no milk lot is created; `dairy-operations.ts#milkAndBlock` remains the milk authority.
- Source: `engine/automation-effects.ts#autoMilking:237-268`; `engine/dairy-operations.ts#milkAndBlock`; `engine/automation.ts#runNightAutomations:522-530`
- Report fix: "Document the seam explicitly in the brief and status tool; do not claim the 18,000,000¢ asset produces saleable milk directly."
- Recommendation: DOC-ONLY — describe `autoMilking` as a stamped milking clock consumed by `advanceHerdForTick`, with `collect` as the gated milk authority and no direct saleable-milk output.
- Also seen in: none

### EC-040 — [F-BG-02] Digester retirement posts proceeds but books no decommission liability (Low)
- Status: CONFIRMED-OPEN — `retire_enterprise` `target:'digester'` (`diversification.ts:749-803`) posts disposal proceeds with no decommission liability; `buildDigester` (`:908-996`) stamps none, and `diversifiedDecommissionLiabilityCents` sums only `energySites[]`.
- Source: `tools/registry/diversification.ts#retire_enterprise:749-803`; `engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents:398-404`, `#buildDigester:908-996`
- Report fix: "Either stamp a published decommission liability on the digester at build … and settle it once on `retire_enterprise`, or document in `lat.md/enterprise-economics.md` that digesters carry no decommission liability."
- Recommendation: Stamp `round(capital × DIVERSIFIED_DECOMMISSION_SHARE)` on `buildDigester` and discharge it once on `retire_enterprise`, OR DOC-ONLY record in `lat.md/enterprise-economics.md` that digesters carry no decommission liability.
- Also seen in: none

### EC-041 — [F-PE-03] Two provider-visible export settlement names share one engine (Low)
- Status: CONFIRMED-OPEN — `sell_power_export` (`:243-306`) and `settle_power_export` (`:307-358`) are both registered; both call `settlePowerExport` and `powerExportLienBlock`; the alias exists only in result data.
- Source: `tools/registry/diversification.ts:243-306,307-358`; `engine/power-system.ts#settlePowerExport`
- Report fix: "Keep both names for compatibility but mark the alias explicitly in the exported schema description and API manifest, or register one canonical tool with a dispatcher-level alias so the provider sees one entry."
- Recommendation: Register one canonical `settle_power_export` tool with a dispatcher-level alias for `sell_power_export`, or DOC-ONLY mark the alias in the exported schema description and `api-manifest.json`; verify double-claim still returns `ALREADY_SETTLED`.
- Also seen in: none

### EC-042 — [SO-02] Energy NAV write-down misattributed to `energyCapacityFactor` (Low)
- Status: CONFIRMED-OPEN — `energyCapacityFactor` (`diversified-enterprises.ts:120-123`) governs settlement/automation uptime (`scoring.ts:903-914`); structure NAV uses private `structureWriteDownCents` (`scoring.ts:286,347`).
- Source: `engine/diversified-enterprises.ts#energyCapacityFactor:120-123`; `engine/scoring.ts#structureWriteDownCents:286,347`, `#uptimeConditionAdjustment:903-914`
- Report fix: "Correct the prompt/design link for structure NAV condition write-down to `src/farmbench/engine/scoring.ts#structureWriteDownCents`; state that `energyCapacityFactor` governs settlement and automation uptime only."
- Recommendation: DOC-ONLY — repoint the prompt's stage-7 NAV citation to `scoring.ts#structureWriteDownCents` and scope `energyCapacityFactor` to settlement and automation uptime; no code change (both effects exist).
- Also seen in: none

### EC-043 — [WI-02] Wind regime multipliers reach settlement only indirectly; applied multiplier absent from status (Medium)
- Status: CONFIRMED-OPEN — `REGIME_SOLAR_WIND` wind multipliers (`weather.ts:1658-1661`) apply to daily `windMs`, while settlement uses `windResourceMultiplier` (`diversified-enterprises.ts:140-146,781-784`); `lastSettledWindMultiplier` is persisted (`:869`) and invariant-bounded (`invariants-extra.ts:273-276`) but not in `energySiteStatus` (`diversification.ts:540-563`).
- Source: `engine/weather.ts#REGIME_SOLAR_WIND:1658-1661`; `engine/diversified-enterprises.ts#windResourceMultiplier:140-146,781-784`, `:869`; `engine/state/invariants-extra.ts:273-276`; `tools/registry/diversification.ts:540-563`
- Report fix: "Add `lastSettledWindMultiplier` and `energyWindReferenceMs` to `energySiteStatus` in `src/farmbench/tools/registry/diversification.ts`, and add a regression forcing drought/wet/cool regimes asserting the ordered generation response."
- Recommendation: Add `lastSettledWindMultiplier` and `energyWindReferenceMs` to `energySiteStatus` in `diversification.ts` and add a regime-ordering regression; keep the multiplier persisted/invariant-bounded.
- Also seen in: none

### EC-044 — [B-F1] Price-per-acre basis omitted from `release_beneficials` result data (Medium)
- Status: CONFIRMED-OPEN — `BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre:30 = 1800` and `releaseBeneficials:157-160` computes `field.acres × 1800`, but the success data (`field-work.ts:1493-1510`) returns no per-acre basis or acreage.
- Source: `engine/beneficials.ts#BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre:30`, `#releaseBeneficials:157-160`; `tools/registry/field-work.ts#release_beneficials:1493-1510`
- Report fix: "Add `priceBasis: 'per_acre'` and `acres` to the `release_beneficials` result data … and restate the entity text as '1,800c per acre'; do not change engine math."
- Recommendation: Add `priceBasis: 'per_acre'` and `acres` to the `release_beneficials` success data (no engine math change) and DOC-ONLY restate the entity text as 1,800c per acre.
- Also seen in: none
