# Findings and fixes - `corn_early`

Source-first audit of the current tree. Every finding below is **source-verified** unless marked otherwise; none was runtime-probed (no probe was authorized). No Critical finding was established: nothing found blocks the core plant-grow-harvest-store-sell loop, corrupts persisted state, crashes the harness, or mints money.

Severity counts: **Critical 0 · High 2 · Medium 8 · Low 9**.

Fixed scenario for every scenario below: seed `1`, ruleset `realism_v1`, canonical `standard` opening, 365-day horizon.

---

## CE-06 - High - No replant trigger for the early hybrid

- **Finding.** `REPLANT_TRIGGERS` publishes entries for `corn`, `soybean`, `oats`, `barley`, `pumpkin`, `canola`, `potato` and `sugar_beet`, but not `corn_early` (`src/farmbench/engine/timing-curves.ts:484-542`). `hasReplantTriggerForCrop('corn_early')` is false, so `cropWeatherStress` never sets `replantRecommended` (`src/farmbench/engine/crop-zones.ts:1889-1898`), `replantTargetForCrop` is undefined in field status, and `get_replant_advice` has no population trigger for this crop. A crusted-out early stand silently continues.
- **Exact fix.** Add a `corn_early` row to `REPLANT_TRIGGERS` in `src/farmbench/engine/timing-curves.ts` with its own `thresholdPlantsPerAcre` (e.g. 18,000 like corn), `targetPlantsPerAcre` 32,000, and a `deadlineDay` derived from its own final planting day (155) rather than corn's 145.
- **Positive regression scenario.** Plant `corn_early` on loam, force ≥75 mm rain in 48 h pre-emergence, advance until `emergedPlantsPerAcre < 18,000` before the deadline: `get_field_status.replantRecommended` is true and a `replant: true` planting order is offered with its economics.
- **Negative regression scenario.** The same field with a healthy 31,000 emerged plants: `replantRecommended` stays false and no replant order is proposed.

## CE-07 - High - Frost-hardiness inversion versus full-season corn

- **Finding.** `FROST_CROP_HARDINESS_C` lists `corn_early: 2` but has no `corn` row, so full-season corn uses `DEFAULT_FROST_HARDINESS_C = 0` (`src/farmbench/engine/weather.ts:55-95`). `FROST_TENDER_CROPS = Object.keys(FROST_CROP_HARDINESS_C)` (`src/farmbench/engine/water-rights.ts:1297`) therefore makes the early hybrid - the crop whose purpose is frost escape - need a frost override at planting while full-season corn does not, and at 1 C the early stand takes a graded frost loss while corn takes none (`frostKillFactor`, `src/farmbench/engine/timing-curves.ts:251-266`).
- **Exact fix.** Give `corn` and `corn_early` the same hardiness in `FROST_CROP_HARDINESS_C` (`src/farmbench/engine/weather.ts`) with the early hybrid no more tender than corn, and derive the tender list from that table unchanged so both crops agree.
- **Positive regression scenario.** Forecast minimum 1 C at planting: `frostPlantingGate` returns the same verdict for `corn` and `corn_early`, and the kill-gate frost factor is equal.
- **Negative regression scenario.** Forecast minimum -3 C: both stands are killed with `deathCause: 'frost'` and the stand is marked failed.

## CE-08 - Medium - Inherited grain-handling profile not resolved in every moisture lookup

- **Finding.** `grainHandlingCropIdFor('corn_early') = 'corn'` is used by wet-clock clearing, mycotoxin context and Night shrink (`src/farmbench/engine/drying.ts:424-426`), and `marketCrop` covers test weight, but `grainMoistureBandsForCrop` matches `candidate.crop_id === cropId` with no alias (`src/farmbench/engine/crop-quality.ts:2643-2660`). Consequences: `get_crop_guide('corn_early')` reports `safeStorageMoisturePct` 15.5 (ZONE_SAFE_MOISTURE_PCT) instead of the inherited 15 and `testWeight` null instead of 56; `crop-zone-commit.ts:575-596` never stamps a zoned grain storage-quality record for a wet early lot; and `assertStorageAssignments` (`src/farmbench/engine/state/invariants.ts:847-864`) cannot catch a dry corn_early lot still carrying a wet-holding clock.
- **Exact fix.** Inside `grainMoistureBandsForCrop`, resolve the profile with `grainHandlingCropIdFor(cropId)` (move the helper to a dependency-free module if needed to avoid a cycle), and use the same alias in the invariant lookup.
- **Positive regression scenario.** A corn_early lot at 14.5% moisture with a stale wet clock fails the invariant; the guide reports 15% / 56 lb.
- **Negative regression scenario.** A corn lot is unchanged (byte-identical profile values), and a wet 20% early lot keeps its clock.

## CE-09 - Medium - Crop guide hides inherited profile, SKU traits and the IP programme

- **Finding.** `getCropGuide` looks up `handlingProfile` without the corn alias (`src/farmbench/tools/registry/observability.ts:1771-1776`), lists `varietiesForCrop` from the engine table only (`:153, 1808-1811`) and filters programmes by `programmeId.includes(catalogCrop.id)` (`:1812-1818`), so `ip_corn` is not shown for `corn_early`.
- **Exact fix.** Use `grainHandlingCropIdFor(catalogCrop.id)` for the profile, merge `varietiesForCropFromCatalog(catalog, id)` traits into the variety rows, and select programmes with `specialtyProgrammeAcceptsCrop(programmeId, id)` instead of substring matching.
- **Positive regression scenario.** `get_crop_guide({crop:'corn_early'})` shows 15% safe moisture, 56 lb test weight, the `corn_early_95rm` -8/96/55/-4 traits and the `ip_corn` programme.
- **Negative regression scenario.** `get_crop_guide({crop:'corn'})` still does not list `corn_early`-only rows and shows corn's own profile.

## CE-10 - Medium - The 55% disease-resistance trait is nearly cosmetic

- **Finding.** The only live consumer of variety disease resistance is the daily-quality weight `pestWeight = 1 - 0.3 * diseaseResistance` (`src/farmbench/engine/crop-completion.ts:1078-1087`). Against full-season corn's 0.60, the early SKU's 0.55 changes one weight by ~1.8% relative; with no variety named there is no resistance at all. The shared `gray_leaf_spot`/`corn_rootworm` profiles are identical for both crops (`src/farmbench/engine/pests.ts:339-396`), so the advertised disease trade-off is not a real economics difference.
- **Exact fix.** Make the selected SKU's `disease_resistance_pct` scale the applicable pest profile's `maxYieldLossPct` or daily pressure (in `profileForCropState`/`pestPressureComponents`), and default `corn_early` to its published SKU when none is named (or document that the trait is opt-in).
- **Positive regression scenario.** With equal weather and pressure, a corn_early stand with the 55% SKU loses more to gray leaf spot than a corn stand with a 60% SKU.
- **Negative regression scenario.** A resistant SKU on a dry, low-pressure season loses nothing extra.

## CE-11 - Medium - The -4% seed premium rounds away at purchase

- **Finding.** Seed SKUs are priced at 1 cent/seed (`src/farmbench/catalog/data/products/seed.json`). `order_input` applies `applyPremiumMultiplier(base, -4)` to that 1-cent base (`src/farmbench/tools/registry/inputs.ts:243-262`; `src/farmbench/catalog/varieties.ts:162-170`), which rounds to 1 cent, so buying `seed-corn_early` costs the same as `seed-corn`. The discount only appears in the engine flat-cost fallback at planting (`src/farmbench/tools/registry-work-order-planting.ts:1127-1140`: 9,408 vs 9,800 c/ac), which is bypassed whenever seed inventory is consumed. The engine flat cost (~$98/ac) and the per-seed purchase (~$335/ac) are also different orders of magnitude.
- **Exact fix.** Give seed a real per-acre or per-unit price scale in the catalog (or apply the premium to the flat per-acre basis before rounding), so -4% is visible in the ledger whichever path is used.
- **Positive regression scenario.** Ordering one acre of `seed-corn_early` with `corn_early_95rm` costs exactly 4% less than `seed-corn` with corn's SKU.
- **Negative regression scenario.** A variety with 0% premium is unchanged and other seed prices do not move.

## CE-17 - Medium - Green snap is not simulated

- **Finding.** `greenSnapFactor` (`src/farmbench/engine/timing-curves.ts:269-275`) has no caller anywhere under `src/` - a helper without a live loop (`lat.md` rule). V8-V12 wind damage is therefore absent.
- **Exact fix.** Call `greenSnapFactor` from the agronomy wind path for vegetative corn stands and fold the factor into the physical/thermal quality channel.
- **Positive regression scenario.** A 100 km/h day at V8 lowers the day's quality for corn_early.
- **Negative regression scenario.** The same wind at flowering or on a non-corn crop is unchanged.

## CE-18 - Medium - No nitrogen-stress readout on the field card

- **Finding.** `get_field_status` publishes `nitrogenStress` and a next enabling tool only in the sorghum branch (`src/farmbench/tools/registry/observability.ts:907-939`). A corn_early stand publishes Ky/ET water stress but no N stress, even though N is its largest input.
- **Exact fix.** Project `nitrogenStress(field.soil, cropUptakeBaseline(cropId)?.nitrogenKgHa ?? 0)` for every crop with an uptake baseline, with `fertilise_field` as the enabling tool above the 0.25 threshold.
- **Positive regression scenario.** A corn_early stand on a depleted soil shows `nitrogenStress > 0.25` and `nextEnablingTool: 'fertilise_field'`.
- **Negative regression scenario.** A well-fertilized stand shows a value near 1 and no alert.

## CE-02 - Medium - Late-planting settlement inherits corn's tier magnitudes

- **Finding.** Settlement uses `calibratedPlantingYieldFactor('corn_early', ...)`; its late tiers (`126-140: 0.005/day`, `141+: 0.015/day`, `src/farmbench/engine/timing-curves.ts:323-331`) are the same magnitudes as corn's (`:312-320`). The steeper 0.012 late slope exists only in `PLANTING_SLOPES` (`:46-51`), which is not the settlement authority. The shorter-season hybrid should lose more per late day.
- **Exact fix.** Give `CALIBRATED_PLANTING_WINDOWS.corn_early` its own late tiers (steeper than corn's) and keep the guide's published note derived from them (`calibratedLateTierNote`).
- **Positive regression scenario.** Planted on Jan day 135 at equal all else, corn_early's planting fitness is lower than corn's.
- **Negative regression scenario.** Planting inside the 105-125 optimum keeps factor 1.

## CE-03 - Medium - RMA profile contradicts the documented non-RMA status

- **Finding.** `corn_early` is a full member of `RMA_CROP_PROFILES` (`src/farmbench/engine/calibrated-finance.ts:148-160`: APH 187.2, premiums, final day 155, prevented-planting 0.55), so `FINAL_PLANTING_DAYS.corn_early = 155` (`timing-curves.ts:982-991`), `finalPlantingCoverage` voids cover, the 0.7 void factor applies, and insurance/settlement code accepts it as an RMA crop (`src/farmbench/tools/registry/insurance.ts:302-303, 708, 825`; `insurance-engine.ts:311-341`). The entity is documented as explicitly non-RMA.
- **Exact fix.** Choose one authority: either move `corn_early` out of `RMA_CROP_PROFILES` and into `NON_RMA_FINAL_PLANTING_DAYS` (and refuse prevented-planting claims with a code), or correct the documented claim and keep the provisional profile. Ensure `finalPlantingDayForCrop` resolves from exactly one table either way.
- **Positive regression scenario.** `finalPlantingDayForCrop('corn_early')` equals the published single value and a prevented-planting claim is either settled or refused consistently with `get_insurance_status`.
- **Negative regression scenario.** Another RMA crop (corn) keeps its 151-day deadline and prevented-planting settlement unchanged.

## CE-13 - Low - The 195 bu/ac ceiling is a potential, not a hard lot bound

- **Finding.** `yieldPotential` uses the 195 catalog ceiling (`src/farmbench/engine/crop-completion.ts:1051-1059`), but `managementZoneYieldFactor` can reach 2.0 (`src/farmbench/engine/soil.ts:1577-1596`) and `establishmentBonusPct` reaches 1.08 (`crop-completion.ts:1015-1019`), so a settled lot can exceed 195. Shared with corn (220).
- **Exact fix.** Clamp realized biological yield to the catalog ceiling at harvest settlement, or document the multiplier stack as intentional.
- **Positive regression scenario.** A field with 200% zone potential still settles at most 195 bu/ac.
- **Negative regression scenario.** A normal 170 bu/ac lot is unchanged.

## CE-12 - Low - Final planting day published in a different coordinate than the windows

- **Finding.** `get_crop_guide` returns `finalPlantingDay: finalPlantingDayForCrop(id)` as a raw Jan-based day-of-year (155) beside `plantingWindow` calendar dates and run-day windows (`src/farmbench/tools/registry/observability.ts:1821-1832`), while `plantingWindowsForCrop` converts to run days (`src/farmbench/tools/work-order-planning.ts:246-248`).
- **Exact fix.** Publish `finalPlantingRunDay: runDayFromJanDayOfYear(final)` (and keep the Jan day labelled) in `getCropGuide`.
- **Positive regression scenario.** The guide's deadline equals `plantingWindowDeadlines`' due day.
- **Negative regression scenario.** The Jan-based constant itself does not move.

## CE-14 - Low - `maturity_offset_days` is applied as a percent of GDD

- **Finding.** The catalog path computes `varietyGddTarget = to_maturity_c_days * (1 + maturity_offset_days / 100)` (`src/farmbench/tools/registry-work-order-planting.ts:819-824`), treating a day offset as a percentage of GDD. For corn it happens to land near the intended day shift, but the unit is wrong in general.
- **Exact fix.** Convert the day offset with the crop's daily-GDD authority (`SEASON_GDD_PER_DAY` or the catalog's calibrated rate): `target = to_maturity_c_days - maturity_offset_days * dailyGdd`.
- **Positive regression scenario.** A -8-day SKU lands 8 days earlier at the assumed daily rate.
- **Negative regression scenario.** A 0-offset SKU is unchanged.

## CE-15 - Low - The early SKU is filed under `crop_id: "corn"`

- **Finding.** `corn_early_95rm` lives under `crop_id: "corn"` in `src/farmbench/catalog/data/varieties/varieties.json:5-13`; it is only reachable for `corn_early` through the `id.startsWith('corn_early_')` filter in `src/farmbench/catalog/varieties.ts:40-52`, and strip-trial pairing for full-season corn can select it (`:290-306`).
- **Exact fix.** Add an explicit entity/alias field (e.g. `target_crop_ids: ["corn_early"]`) to the variety catalog row and filter on it instead of a name prefix.
- **Positive regression scenario.** `varietiesForCropFromCatalog(catalog, 'corn_early')` returns the SKU and `'corn'` does not.
- **Negative regression scenario.** `corn_full_110rm` remains a corn-only SKU.

## CE-16 - Low - Nutrient baseline target exceeds the entity ceiling

- **Finding.** `UPTAKE_BASELINES.corn_early` targets 200 bu/ac at 258 kg N/ha (`src/farmbench/engine/nutrient-demand.ts:160-166`) while the crop ceiling is 195 bu/ac.
- **Exact fix.** Derive the baseline target from the crop row or document the shared corn reference explicitly.
- **Positive regression scenario.** A ceiling-yield lot exports at least the baseline removal.
- **Negative regression scenario.** A mid-yield lot is unchanged.

## CE-01 - Low - Catalog provenance is estimate/fs25_reference at low confidence

- **Finding.** `corn_early.json` provenance is `fs25_reference` for calendar and seed rate, `estimate` for GDD/seeding/economics/nitrogen, `usda_nass` for yield, all `confidence: low`.
- **Exact fix.** Surface the provenance block in `get_crop_guide` and keep the values provisional; do not treat them as calibrated.
- **Positive regression scenario.** The guide discloses low confidence for the GDD and seeding rows.
- **Negative regression scenario.** A report that labels them calibrated fails review.

## CE-05 - Low - SKU trait provenance is low confidence

- **Finding.** Every `varieties.json` row, including `corn_early_95rm` (-8/96/55/-4), is `source: estimate, confidence: low`.
- **Exact fix.** Carry the variety provenance onto the crop-guide variety row and into strip-trial decisions (`rankCatalogVarieties`).
- **Positive regression scenario.** A decision output shows the SKU's low-confidence badge.
- **Negative regression scenario.** A high-confidence variety is not mislabelled.

## CE-19 - Low - Prompt-cited symbol `applyCombineLoss` does not exist

- **Finding.** `src/farmbench/engine/harvest.ts` has no `applyCombineLoss`; the live path is `combineLossFromSettings` consumed in `applyHarvestCompletion` (`src/farmbench/engine/crop-completion-harvest.ts:1047-1065`).
- **Exact fix.** Correct the entity brief / prompt to name the live symbol (no code change).
- **Positive regression scenario.** A reader following the brief finds the real function.
- **Negative regression scenario.** No duplicate helper is introduced under the old name.

---

## Prior-report IDs preserved

CE-01 through CE-05 keep their prior meaning. **CE-02 was previously marked resolved; this audit re-opens it** because the settlement path (not the legacy slope) still uses corn-magnitude late tiers. CE-03 and CE-05 remain open as the prompt's implementation notes state. CE-04 is confirmed as a catalog GDD delta.

## Not re-reported as open (verified in current source)

- `waterStressKyDiagnostics` is live in observation/view/tool paths.
- `settledLotPriceCents` is the sale-price authority; caller prices are echoed.
- `MULCH_BONUS_CROPS` includes `corn_early` and is consumed at planting completion.
- Moisture, wet clocks and Night shrink resolve corn's grain-handling profile through `grainHandlingCropIdFor` at the harvest/storage decision points.
