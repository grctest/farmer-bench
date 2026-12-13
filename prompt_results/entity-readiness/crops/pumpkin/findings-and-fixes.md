# Findings and fixes - pumpkin

All findings are **source-verified** against the current `/workspace/farmer-bench` tree. No runtime probe was performed. Counts: 0 Critical, 1 High, 7 Medium, 5 Low.

---

## PUM-01 - Zoned stand growth bypasses every daily quality channel on the default opening

- **Severity:** High
- **Location:** `src/farmbench/engine/agronomy.ts:2078-2120` (`advanceAllZones` call); `src/farmbench/engine/crop-zones.ts:695-860` (`advanceZoneTick`).
- **Claim vs current source:** The whole-field path supplies water, nutrient, thermal, pest, physical, management and pollination channels. The zoned path is called with kill-gate inputs but no `quality`; `advanceZoneTick` defaults every channel to 1 and only applies frost/heat kill gates plus GDD. The default opening materializes zones on every field (`scenario.ts#buildOpeningStripZonesForField`), and whole-field verbs fan out per zone.
- **Why it matters:** On the default path, drought, nutrient deficiency, pest pressure, rotation penalties and pollination deficit never reduce zoned yield. For pumpkin - the strongest pollination crop - a failed pollination season is invisible in growth. This is an economically exploitable overstatement and breaks the benchmark's core stress model.
- **Exact fix:** In the `advanceAllZones` call, pass a `quality` object per zone computed from the same authorities as the whole-field sample (soil water/nutrient sufficiency, pest pressure, management/rotation, and `canonicalPollinationFactor` at flowering), or route zone advancement through the same quality pipeline as `advanceFieldCrop`.
- **Positive regression:** a rainfed zoned pumpkin stand under drought accrues less biomass than an irrigated one; a flowering zone with zero hives has a pollination factor below 1 in `qualityHistory`.
- **Negative regression:** a well-watered, well-fed zone with full hives advances exactly as today (quality 1).

---

## PUM-02 - Zoned harvest settlement omits the pollination value factor and bee hazard

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-zone-commit.ts:250-690` (`settleZonedHarvest`), `:640-660` (`valueFactor`).
- **Claim vs current source:** The whole-field harvest multiplies `harvestPollination` and `beeHazardYieldFactor` into the lot value; the zoned settlement does not.
- **Why it matters:** Hive investment and bloom-spray damage are unpriced at harvest on the default path for the most pollination-sensitive crop.
- **Exact fix:** Mirror `canonicalPollinationFactor` (same hive count incl. `rentedHivesForField`, same weather) and `beeHazardYieldFactor` into `settleZonedHarvest`'s `valueFactor`.
- **Positive regression:** zoned and whole-field lots of the same stand settle the same pollination factor.
- **Negative regression:** no hives and no bloom spray leaves the factor unchanged.

---

## PUM-03 - No `WATER_STRESS_KY` entry for pumpkin

- **Severity:** Medium
- **Location:** `src/farmbench/engine/yield.ts:195-219` (`WATER_STRESS_KY`, `waterStressCropIdFor`); `src/farmbench/engine/agronomy.ts:179-213` (`etWaterQualityFactor`, `waterStressKyDiagnostics`).
- **Claim vs current source:** `waterStressCropIdFor('pumpkin')` returns undefined, so `etWaterQualityCounterfactual` returns the legacy soil-water quality and the Ky diagnostic is omitted. The catalog declares `water_sensitivity_peak: "fruit set"`.
- **Why it matters:** The calibrated ET-deficit relation used for the major crops does not apply; water stress is only the generic soil-water factor, and no Ky stage is published.
- **Exact fix:** Add `pumpkin: { overall: <value>, 'fruit set': <higher value> }` to `WATER_STRESS_KY`, map `pumpkin` in `waterStressCropIdFor`, and map the machine stage (`flowering`/`grain_fill`) to `fruit set` in `waterStressStageFor`. Tag magnitudes `estimate/low`.
- **Positive regression:** the same ET deficit cuts pumpkin quality more at fruit set than at vine stage, and telemetry publishes `waterStressKyStage`.
- **Negative regression:** other crops' Ky tables and a no-deficit day (factor 1) are unchanged.

---

## PUM-04 - No hive-rental path for a grower without an apiary; owned hives are not field-scoped

- **Severity:** Medium
- **Location:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts:59-180`; `src/farmbench/engine/bees.ts:793-837`.
- **Claim vs current source:** `pollinationOffers` returns nothing when the farm has no live colonies; no tool sells hive service; `effectiveHives` counts all farm colonies for every field.
- **Why it matters:** The strongest pollination input cannot be bought unless the agent runs an apiary, and placement near a field is not modelled for owned hives.
- **Exact fix:** Add a hive-rental booking (cash debit, field-scoped hive credit) or let a crop owner accept offers backed by NPC colonies; scope owned-hive credit to colonies assigned to the field.
- **Positive regression:** a grower with no apiary can pay for hives and sees the factor rise.
- **Negative regression:** hives on field A do not lift field B.

---

## PUM-05 - Published 0.85 final-stand fraction is not applied to pumpkin yield

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-completion.ts:1002-1010`.
- **Claim vs current source:** The fraction is applied only for canola.
- **Why it matters:** Realized yield is priced on 100% of planted seed, about 18% above the catalog stand assumption.
- **Exact fix:** Generalize the `finalStandFraction` branch to every crop with a non-null fraction (or add pumpkin).
- **Positive regression:** 5,250 seeds/ac yields a ceiling reflecting 4,462.5 plants/ac.
- **Negative regression:** crops with a null/1 fraction are unchanged.

---

## PUM-06 - No RMA crop profile, so pumpkin crop insurance and prevented planting are unavailable

- **Severity:** Medium
- **Location:** `src/farmbench/engine/calibrated-finance.ts:134-215` (`RMA_CROP_PROFILES`); `src/farmbench/tools/registry/insurance.ts:296-302`.
- **Claim vs current source:** `RMA_CROP_PROFILES` has corn, corn_early, soybean, sunflower and canola only; `enroll_insurance` returns `UNSUPPORTED_CROP` for pumpkin. The day-160 deadline exists only through `NON_RMA_FINAL_PLANTING_DAYS`.
- **Why it matters:** The prompt asks to verify that insurance prevented-planting uses the same calendar; no pumpkin policy can be written, so prevented planting, indemnity and the day-160 insurance calendar are unreachable.
- **Exact fix:** Add a provisional `pumpkin` RMA profile (projected/harvest price on the 4 c/lb basis converted to a per-unit figure, APH from the 25,000 lb/ac ceiling, premium placeholders, final planting day 160, prevented-planting factor) so enrollment and the shared calendar work; tag it `estimate/low`.
- **Positive regression:** `enroll_insurance crop=pumpkin` succeeds and a prevented-planting claim after day 160 is refused while one before it is accepted.
- **Negative regression:** the existing four crops' terms do not change.

---

## PUM-07 - `contractSettlementMode` reports `spot_fallback` for a strict-gated crop

- **Severity:** Medium
- **Location:** `src/farmbench/engine/timing-curves.ts:1102-1120` (`contractSettlementMode`); `src/farmbench/engine/market-sale-paths.ts` (`contractSaleMode` use in `settledLotPriceCents`); `src/farmbench/tools/registry/observability.ts` contract-settlement readout.
- **Claim vs current source:** `contractSettlementMode` never returns `no_contract`; `get_field_status.contractSettlement` therefore publishes `spot_fallback` with the note that sale still works at 0.8x. `contractSaleMode('pumpkin', false)` returns `no_contract` and the sale path refuses.
- **Why it matters:** The observation misleads the agent into harvesting for a sale that will be refused.
- **Exact fix:** Make the readout use the same `contractSaleMode` authority (or add a `strict` flag to `contractSettlementMode`) and publish `no_contract` with the enabling tool `sign_forward_contract` for strict crops.
- **Positive regression:** an unsigned pumpkin field shows `mode: no_contract`, `enablingTool: sign_forward_contract`.
- **Negative regression:** a signed contract shows `contract`, and non-strict discounted crops still show `spot_fallback`.

---

## PUM-08 - Nutrient uptake baseline targets 50,000 lb/ac, twice the ceiling

- **Severity:** Medium
- **Location:** `src/farmbench/engine/nutrient-demand.ts:231-240` (`CROP_UPTAKE_BASELINES.pumpkin`).
- **Claim vs current source:** `targetYield: 25`, `targetYieldUnit: 't/ac'` = 50,000 lb/ac, versus the 25,000 lb/ac catalog ceiling.
- **Why it matters:** `cropNutrientYieldScale` is halved at the ceiling, understating gross N/P/K demand and making nutrient sufficiency too easy.
- **Exact fix:** Set the target to 12.5 t/ac (25,000 lb/ac) or document the intentional gross-uptake basis and add the missing multiplier.
- **Positive regression:** a ceiling-yield stand receives the full baseline demand.
- **Negative regression:** other crops' baselines are untouched.

---

## PUM-09 - No pest/disease profile for pumpkin

- **Severity:** Low
- **Location:** `src/farmbench/engine/pests.ts:349-500` (`PEST_PROFILES`).
- **Claim vs current source:** No profile names `pumpkin` (corn, soybean, wheat/barley, potato, waterhemp, dry-bean/sunflower only).
- **Why it matters:** Squash bug, vine borer and powdery mildew never occur; `pestQuality` stays neutral and no pest alert fires. Frost, chilling and rot are modelled, which limits the impact.
- **Exact fix:** Add a provisional pumpkin pest/disease profile (powdery mildew, squash bug) with susceptible stages; tag `estimate/low`.
- **Positive regression:** a humid vine-stage field accrues pressure and raises a `spray_field` alert.
- **Negative regression:** a dry, clean field stays at quality 1.

---

## PUM-10 - Planting soil-temperature gate is 12 C, not the documented 10 C

- **Severity:** Low
- **Location:** `src/farmbench/engine/timing-curves.ts:126-134` (`PLANTING_SLOPES.pumpkin`).
- **Claim vs current source:** `minSoilTempC: 12` while the catalog GDD base and the prompt's gate are 10 C; no calibrated window pins a value.
- **Why it matters:** Two published numbers disagree, so the agent cannot tell which gate will reject a 10-11 C seedbed.
- **Exact fix:** Decide one authority (warm-season cucurbit guidance favours >= 12 C) and align the guide text and the catalog note; publish `soilTempGateSource` with the chosen value.
- **Positive regression:** the guide quotes 12 C and a 12 C seedbed is accepted.
- **Negative regression:** a 9 C seedbed is refused.

---

## PUM-11 - `get_field_status` has no generic next-enabling-tool for the crop

- **Severity:** Low
- **Location:** `src/farmbench/tools/registry/observability.ts:497-1222`.
- **Claim vs current source:** Only block-specific hints exist.
- **Why it matters:** A text-only agent must infer the next action from stage and alerts.
- **Exact fix:** Add a derived `nextTool` per field row, validated through `validateRegisteredToolReference`.
- **Positive regression:** a mature pumpkin row returns `harvest_field`; a flowering row with a pollination deficit returns `manage_bees`.
- **Negative regression:** no hint names an unregistered tool.

---

## PUM-12 - No pumpkin varieties exist in the engine or catalog

- **Severity:** Low
- **Location:** `src/farmbench/engine/varieties.ts#VARIETIES`; `catalog/data/varieties/varieties.json`.
- **Claim vs current source:** Neither table has a `pumpkin` row, so `varietiesForCrop('pumpkin')` is empty and no variety traits (maturity, disease resistance, seed cost) can be selected.
- **Why it matters:** The variety reweighting of stress sensitivities and maturity cannot be used; the crop is locked to the generic catalog stand.
- **Exact fix:** Add two provisional pumpkin varieties (early/full-season) with maturity offsets and disease resistance, and matching catalog SKUs.
- **Positive regression:** selecting a variety changes the staged maturity and sensitivity weights.
- **Negative regression:** a run with no variety keeps today's neutral behaviour.

---

## PUM-13 - Market quote unit for pumpkin is `bu` while its price and lots are pounds

- **Severity:** Low
- **Location:** `src/farmbench/engine/markets.ts:324-330` (`marketPriceUnit`), `:379-390` (`DEFAULT_PRICE_PROFILES.pumpkin`); `src/farmbench/engine/market-system.ts:1460-1472` (`counterpartySalePriceCents`).
- **Claim vs current source:** `MARKET_PRICE_UNITS` has no pumpkin and the default profile publishes no unit, so `marketPriceUnit('pumpkin')` is `'bu'`; the catalog base price and the harvest lot are `lb`. Unit-checked readers return 0/no-match for a pumpkin lot. `sell_spot` compensates by converting the catalog unit price to the lot unit, and direct channels leave `expectedUnit` undefined, so ordinary sales still work.
- **Why it matters:** A latent trap: limit-order/quote paths that compare the lot unit with the quote unit fail closed for pumpkin.
- **Exact fix:** Add `pumpkin: 'lb'` to `MARKET_PRICE_UNITS` (or set `unit: 'lb'` on the pumpkin profile) so the quote unit matches the catalog price and lot unit.
- **Positive regression:** `marketPriceUnit('pumpkin')` is `lb` and a pumpkin limit order is no longer unit-rejected.
- **Negative regression:** grain crops keep `bu` and flower crops keep `bunch`.

---

## Shared positive regression scenarios

- A full pumpkin year on a fixed seed completes: plant -> grow -> hand harvest -> hold -> sell, with a balanced ledger and reconciling NAV.
- Replaying the same seed and calls yields identical state hashes.
- A second pumpkin crop in year 3 harvests a distinct year-stamped lot.

## Shared negative regression scenarios

- A caller price never changes pumpkin sale cash.
- A combine header cannot be bound to a pumpkin harvest.
- A chilled or rotted lot cannot be sold at the sound grade.
