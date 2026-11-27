# Findings and fixes — Oats entity audit

All findings are **source-verified** (current `src/` read directly). No runtime probe was authorized, so no finding is labeled `runtime-probed`. Severity: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead, materially misleading, economically exploitable, major compliance gap; Medium = partial mechanic, hidden state, material friction; Low = localized schema/doc/helper drift.

Counts: **Critical 0 · High 4 · Medium 8 · Low 4**.

---

## OAT-01 — `straw_yielding` flag never produces an oats byproduct lot (High)

The `straw_yielding` flag is present in `crops/oats.json:72` and typed in `catalog/schemas.ts:224`, but no engine or tool reads it. At harvest only a residue number is written (`crop-completion.ts:1249-1255`); a straw lot exists solely through a separate generic `bale_straw` work order (`crop-operations.ts:1278-1316`) that is not keyed to the flag and mints no lot automatically. The flag is therefore a catalog label, not an oats loop.

- **Fix:** in `engine/crop-completion.ts#applyHarvestCompletion` (around `:1249`), resolve the crop definition via `catalog/crops.ts#findCropDefinition` and, when `crop.flags.includes('straw_yielding')`, mint a deterministic `L-{order.id}-STRAW` inventory lot (kg, quantity from `residueKgHaForHarvest`) in the same state update; keep `bale_straw` as the recovery path for an already-harvested field. Add a schema/flag-assertion in `catalog/crops.ts#parseCropCatalog` so a `straw_yielding` crop without a handler cannot pass validation.
- **Positive regression:** plant → harvest `oats` at maturity with no extra work order; assert one grain lot plus one `straw-bedding` kg lot with positive integer quantity in `state.inventory` and an `other_income` ledger posting.
- **Negative regression:** harvest a non-`straw_yielding` crop (e.g. `potato`); assert no straw lot is minted and residue accounting is unchanged, and that a rejected harvest (pre-mature) mints neither lot.

## OAT-02 — No oats nurse-crop option is discoverable or persisted (High)

`nurse`/nurse-crop appears nowhere in `src/`; the companion-crop seam `engine/intercropping.ts#INTERCROP_PROFILES:40-63` publishes only clover, vetch and cereal rye. An agent cannot choose an oats companion role deliberately; there is no persisted field state distinguishing "oats as nurse crop" from a normal grain crop.

- **Fix:** extend `engine/intercropping.ts#INTERCROP_PROFILES` with an oats-compatible companion entry (or add a first-class `nurseCrop` field on `FieldState` via `state/field-state.ts`), gate it in `tools/registry/intercropping.ts#intercroppingToolEntries` (`plant_intercrop`), and have `engine/agronomy.ts#createAgronomySystem` consume the persisted flag to apply an establishment-competition/N-credit effect; expose it in `get_intercrop_status` and `get_field_status`.
- **Positive regression:** `plant_intercrop companionId=<oats-compatible>` on a field with an oats grain stand; assert field state records the nurse role and the companion factor changes `physicalQuality` and soil N at termination.
- **Negative regression:** plant oats without the companion; assert `intercropFactor` stays exactly 1 and no N credit is banked, so no phantom inventory or nutrient mint occurs.

## OAT-03 — Catalog's 60 lb/ac N reference never reaches agronomy (High)

`crops/oats.json:103` sets `nitrogen_reference_lb_ac: 60`, but the only source reader is `catalog/economics.ts:127-135` (seed-cost estimate). The live demand is an independent constant `nutrient-demand.ts:156-162` (99 kg N/ha at a 100 bu/ac target ≈ 88 lb/ac), and `nutrient-recommendations.ts` publishes only corn/soybean guidance (`cornNitrogenRecommendation:479`, no small-grain function). This silently replaces the advertised small-grain recommendation.

- **Fix:** add `smallGrainNitrogenRecommendation` to `engine/nutrient-recommendations.ts` reading the crop definition's `nitrogen_reference_lb_ac`, register a `get_nitrogen_guidance` tool in `tools/registry/observability.ts` for oats/barley/wheat, and have `tools/registry-work-orders.ts#createFertilizerWorkOrder` echo the engine rate in `ignoredArgs` when a caller supplies a different `rateLbPerAc`; reconcile `UPTAKE_BASELINES.oats` to the catalog reference.
- **Positive regression:** call the guidance tool for `oats`; assert a 60 lb/ac band is returned and a correctly timed split-N order at that rate produces full `nutrientQuality` and no burn factor.
- **Negative regression:** supply a 200 lb/ac caller rate; assert the handler does not raise the applied rate above the engine band, over-application incurs `burnFactorsForSoil`, and no extra N is minted into soil.

## OAT-04 — `predictedFloweringDayFor` publishes maturity as flowering (High)

`phenology.ts:13-33` computes `plantingDay + round(gddTarget / 12)`. For oats `gddTarget = 1100` (the maturity requirement), so the published date is the maturity date (~92 days after planting), while `stageForGdd` reaches `flowering` at 0.5–0.7 of the target (`:280-294`) — roughly 40 days earlier. `createCropStand:227` and the nightly refresh `:363` both store this value, and `observe-views.ts:1537-1539` exposes it as `predictedFloweringDay` for heat/pollination planning.

- **Fix:** change `phenology.ts#predictedFloweringDayFor` to divide a flowering-fraction of the target (e.g. the `flowering` stage midpoint 0.6 × `gddTarget`) or accept an explicit `floweringGdd` parameter sourced from a catalog stage table; update both call sites (`:227`, `:363`) and the observation copy.
- **Positive regression:** plant oats on day 90 with 1100 GDD target; assert `predictedFloweringDay` ≈ 90 + round(0.6×1100/12) and that the first tick where `stage==='flowering'` is within a few days of that date.
- **Negative regression:** request an invalid/zero GDD target; assert the existing `RangeError` still fires and that non-vernal oats do not shift the date via photoperiod/vernalization.

## OAT-05 — `storage_sensitive` flag and high-airflow/mould note are display-only (Medium)

Oats' `grain-handling.json:91` note warns of high mould risk and the flag `storage_sensitive` is declared (`crops/oats.json:72`), but no source reads either. Spoilage uses crop-agnostic `mycotoxinRiskIndex` (`drying.ts:565-585`, wetness above 14 %, warmth above 10 °C), `siloHeatingRisk` (`storage-logistics.ts:441-456`, >20 %/20 °C/>24 h) and generic 0.001/night shrink (`drying.ts:236-304`). `handling_notes` is only echoed by `storage.ts:1491`.

- **Fix:** thread the grain-handling profile and the `storage_sensitive` flag into `drying.ts#grainNightShrinkLoss`/`mycotoxinRiskIndex` so safe-moisture and mould coefficients come from `oats.safe_storage_moisture_pct`/`test_weight_lb_per_bu`; derive the mould multiplier from `aerationEquilibriumMoisturePct` so high airflow changes realized grade, not just a displayed note.
- **Positive regression:** store an oats lot at 18 % moisture warm with no aeration; assert higher `mycotoxinRiskIndex`, a `sample` effective grade at `sell_spot`, and lower cash than a 12.5 % aerated lot.
- **Negative regression:** aerate the wet lot to equilibrium ≤13 % with the fan cost posted; assert the sample-grade suspicion clears and shrink is reduced, with no negative quantity or unbalanced ledger.

## OAT-06 — Population-band check compares bu/ac to seeds/ac (Medium)

`registry-work-order-planting.ts:648-654` computes `effectiveSeedsPerAcre = seedUnits / field.acres` and compares it to `populationBand` values in seeds/ac (oats 500,000–1,800,000, `seed-populations.ts:130-134`). For a correct 2.5 bu/ac oats planting the value is ~2.5, so every valid planting emits `population_out_of_band:3:500000_1800000`.

- **Fix:** replace the raw ratio with `seedRateSeedsPerAcre(crop.id, seedRate)` (or `seedPopulationForCrop(crop)`) and compare `seedUnits/field.acres × seedsPerCatalogUnit` to the band; keep the warning only for a genuinely out-of-band converted population.
- **Positive regression:** plant `oats` at 2.5 bu/ac; assert no `population_out_of_band` warning and `seedPopulationForCrop` reports 1,240,000 seeds/ac accepted.
- **Negative regression:** plant at 0.02 bu/ac; assert the converted population (~9,920 seeds/ac) is rejected/warned and no seed is silently debited on a rejected order.

## OAT-07 — `get_crop_guide` ignores the catalog for oats (Medium)

`tools/registry/observability.ts:774-881` explicitly does `void context` (`:786`), returns a generic bulletin with hardcoded stages and `ZONE_GDD_TARGETS[crop]`; it publishes no oats window, seed rate/unit, GDD basis, moisture band or forecast. The tool is advertised in `lat.md/crops.md` as exposing oats window/stages/forecast.

- **Fix:** in `getCropGuide.invoke`, read `context?.catalog.crops.crops` and call `catalog/crops.ts#findCropDefinition`; return `planting.window`, `planting.optimal_window`, `planting.seed_rates`, `gdd`, `yield_ceiling`, `nitrogen_reference_lb_ac` and `flags`, plus the grain-handling profile for the crop, before the generic zone bulletin.
- **Positive regression:** call `get_crop_guide crop=oats`; assert the response contains Mar 20–Apr 25, 2.5 bu/ac, 4.4/29/1100, 90 bu/ac and the 32 lb/bu profile.
- **Negative regression:** call with an unknown crop or no catalog; assert a clear `UNKNOWN_CROP`/fallback result and no fabricated numbers.

## OAT-08 — `specialtyCropEconomicsBand` has no live caller (Medium)

`crop-quality.ts:675-...` contains an oats-specific band (`oats: {yieldSpread:0.16, costSpread:0.1}`, `:670`) but grep finds no consumer outside its definition/public barrel. Feed-vs-food grade margin bands therefore never reach a tool, settlement or observation.

- **Fix:** wire `specialtyCropEconomicsBand` into `tools/registry/quotes.ts` (`get_crop_price_quote`/equivalent) and `engine/observe-views.ts` so a feed-grade and food-grade oats price/margin band is published; consume the persisted lot grade in `market-sale-paths.ts#settledLotPriceCents` for band selection.
- **Positive regression:** request an oats quote for a `sample`/feed lot and an `US No. 1` lot; assert distinct p10/p50/p90 margins and that the settled cash matches the corresponding band.
- **Negative regression:** request a quote with unknown grade/crop; assert neutral fallback and no caller-controlled band widening.

## OAT-09 — No contract fallback factor for oats (Medium)

`timing-curves.ts:798-822` limits `CONTRACT_GATED_CROPS` to potato/sugar_beet/pumpkin, so `contractSettlementMode('oats', false)` always returns `'contract'` and `CONTRACT_FALLBACK_FACTOR = 0.8` is never applied to oats. `SPECIALTY_PROGRAMME_TERMS:584-693` also has no oats food-grade programme, so a lost food-grade contract has no priced fallback path distinct from generic grade discounting.

- **Fix:** add an oats food-grade programme to `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (approved `seed-oats` SKU, moisture/TW spec), add `oats` to `CONTRACT_GATED_CROPS` when that contract is absent, and apply `CONTRACT_FALLBACK_FACTOR` in `crop-completion.ts#applyHarvestCompletion` (`:952-955`) and at each sale outlet.
- **Positive regression:** harvest oats with no signed food-grade contract; assert a 0.8 feed/spot factor appears on the lot and settled cash is 80 % of the contracted-band price.
- **Negative regression:** sign the in-spec contract and deliver on time; assert the fallback factor is not applied and premium/grade are paid once, with no double count.

## OAT-10 — Generic harvest/drying grade moisture thresholds (Medium)

`crop-completion.ts:1179` passes the literal `15.5` to `harvestGrade` (`harvest.ts:115-133`), and `grainGradeAfterDrying` uses 15/18 (`crop-quality.ts:889-898`), while the oats profile publishes a 16 % severe gate and 12–13 % safe band (`grain-handling.json:79-86`). The 32 lb/bu test weight is correctly handled by `grainTestWeightBand`, but the moisture side of grade is not crop-calibrated.

- **Fix:** pass `handlingProfile.elevator_severe_moisture_pct` and `ideal_harvest_moisture_pct` from `crop-completion.ts#applyHarvestCompletion` into `harvestGrade`, and make `grainGradeAfterDrying` accept target/severe moisture from the grain-handling profile at its call sites (`drying.ts:368,954`).
- **Positive regression:** harvest oats at 15.8 % moisture; assert grade is not `high moisture` below the 16 % gate and that drying to 12.5 % yields the expected grade step.
- **Negative regression:** harvest at 16.5 %; assert `high moisture` grade, a dockage at settlement, and that drying restores grade without changing dry matter incorrectly.

## OAT-11 — Stone penalty does not apply to oats (Medium)

`soil-grading.ts:173-177` defines `STONE_SENSITIVE_CROPS = {potato, sugar_beet}`; `crop-completion.ts:915-919` only reads `field.stoneLoad` for those crops, so an oats field with stones never takes bruise dockage even though `stoneLoad` is observed and `rockIngestionOutcome` can still damage the combine.

- **Fix:** add `oats` (and other small grains) to `STONE_SENSITIVE_CROPS` with a grain-appropriate dockage curve, or introduce a `stoneDockageByCrop` table in `soil-grading.ts` consumed at `crop-completion.ts:915-919`.
- **Positive regression:** harvest oats from a high-stone field; assert lot dockage and lower value, and a rock-ingestion downtime post when no trap is engaged.
- **Negative regression:** harvest from a stone-free field or with a cleaner/pick pass; assert zero bruise dockage and unchanged value.

## OAT-12 — No published population replant trigger for oats (Medium)

`timing-curves.ts:397-408` defines `REPLANT_TRIGGERS` for corn and soybean only; `crop-zones.ts:1306-1314` sets `replantRecommended` false for any crop with `hasReplantTriggerForCrop() === false`. Oats crusting still reduces emerged plants (`agronomy-field-weather.ts` → `crustEmergenceFactor`), but the agent gets no actionable replant recommendation for a thin stand.

- **Fix:** add an oats entry to `REPLANT_TRIGGERS` derived from the 2.5 bu/ac × 32 lb/bu × 15,500 seeds/lb population (target ≈1.24 M plants/ac, threshold proportional to the 0.85 final-stand fraction) and a realistic early-season deadline; keep `replantTriggered` typed to the expanded table.
- **Positive regression:** crust an early oats stand below the threshold before the deadline; assert `replantRecommended: true`, an actionable `REPLANT_REQUIRED` economics result, and a replant work order that rebinds seed/labour/machine.
- **Negative regression:** a thin stand after the deadline or a healthy stand; assert no replant recommendation and no duplicate seed debit.

## OAT-13 — `stubble_crop` flag has no harvest residue effect (Low)

`crops/oats.json:72` declares `stubble_crop`, but `crop-completion.ts:1249-1255` computes residue generically and `PLOW_REQUIRED_AFTER_CROPS:149` contains root crops, not oats. The comment at `:556` mentions stubble crops but the actual test is `MULCH_BONUS_CROPS.has(crop.id)` (`timing-curves.ts:824-834`), not the flag.

- **Fix:** in `applyHarvestCompletion`, read the crop definition's `stubble_crop` flag to select a small-grain stubble residue fraction and expose `field.strawFate`/residue in observation; keep generic residue as the fallback for unflagged crops.
- **Positive regression:** harvest oats; assert the stubble-specific residue kg/ha persists and that `setStrawFate`/`bale_straw` consume it.
- **Negative regression:** harvest a non-stubble crop; assert residue and plow-required flags are unchanged from today's behavior.

## OAT-14 — `nitrogenStressFactor` is an unwired helper (Low)

`yield.ts:97-104` defines `nitrogenStressFactor`, but no engine/tool caller exists outside public barrels. Low N sufficiency reaches quality only through `crop-nutrients.ts#applyCropNutrientUptake` Liebig min and burn factors, so the named helper's published behavior is not the live mechanism.

- **Fix:** either call `nitrogenStressFactor(nutrientQuality)` inside `agronomy.ts`'s quality sample (with a documented single-writer rule to avoid double-counting) or remove the helper from the advertised surface and update `lat.md/crops.md:23`.
- **Positive regression:** low-N oats field; assert the factor's numeric output equals the quality channel actually used in settlement.
- **Negative regression:** sufficient N; assert factor 1 and no double multiplication of the N channel.

## OAT-15 — 340 L/ha reference and oats variety discovery are partial (Low)

`crops/oats.json:40-43` publishes `fs25_reference_seed_rate: 340 L/ha`, but no source reads it — planting fuel comes from per-operation `machineFuelBurnL`. No oats variety appears in `engine/varieties.ts#VARIETIES` or `catalog/data/varieties/varieties.json`, so `varietiesForCrop('oats')` is empty and `rankVarietiesCanonical` has nothing to offer.

- **Fix:** either wire a documented L/ha→fuel conversion into `registry-work-order-planting.ts#createPlantingWorkOrder` result data (advisory only, no double charge) or mark the reference as display-only in the catalog schema; add at least one oats variety row with GDD/yield/drought traits consistent with the 1100 GDD target.
- **Positive regression:** request oats variety ranking; assert a nonempty catalog-backed list and a fuel advisory consistent with 340 L/ha.
- **Negative regression:** unknown variety id; assert `UNKNOWN_VARIETY` with available options and no state mutation.

## OAT-16 — Frost planting gate excludes oats (Low)

`water-rights.ts:766-772` `FROST_TENDER_CROPS` omits oats, so `frostPlantingGate` never applies at planting. Post-emergence frost kill does work via `agronomy.ts#hardinessThresholdC` (−5 °C for oats, `:183-192`) and `frostKillGate` (`:1151-1165`), but an early-March frost forecast cannot prompt an explicit override before commitment.

- **Fix:** add `oats` (and other early spring grains) to `FROST_TENDER_CROPS` with an oats-appropriate hardiness-derived threshold, keeping `frostOverride` as the priced recovery path; document the distinction between planting-time frost and post-emergence kill.
- **Positive regression:** plant oats with a forecast min ≤2 °C; assert `FROST_RISK` with `requiresOverride:true`, and with override assert `failedStandRisk` persisted on the order.
- **Negative regression:** forecast above threshold or a protected field; assert no gate and unchanged planting behavior.

---

## No-mint / non-regression observations (verified, not findings)

- 2.5 bu/ac seed is converted with 32 lb/bu and 15,500 seeds/lb (`seed-populations.ts:198`, arithmetic 1,240,000 seeds/ac) — no 56/60 lb/bu default leaks.
- `grainTestWeightBand` uses the oats 32 lb/bu catalog profile (`crop-quality.ts:864-883`), so lot TW is not inherited from corn/soybean.
- `settledLotPriceCents` clamps payable price to the graded engine quote and ignores caller prices (`market-sale-paths.ts:108-182`).
- Rejected harvests throw before minting a lot (`crop-completion.ts:756-795`); combine loss is single-writer (`harvest.ts:16-20`).
- Severe-moisture rejection returns unchanged state and names `dry_batch` (`markets-tool-sell-spot.ts:304-326`).
- Cash/ledger and lot invariants are checked each tick (`tick.ts:102-104`, `state/invariants.ts:699,807,967-975`).
