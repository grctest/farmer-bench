# Findings and fixes — `corn_early`

All findings are `source-verified` (current `src/` reads). No runtime probe was run; none of these are claimed as observed dispatcher failures. Severity: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; Medium = partial mechanic, hidden state, material agent friction; Low = localized schema/document/helper drift.

## CE-01 — High — Variety disease/drought/cold traits are dead for `corn_early`

`corn_early_95rm` declares `maturity_offset_days:-8`, `yield_potential_pct:96`, `disease_resistance_pct:55`, `seed_cost_premium_pct:-4` in `src/farmbench/catalog/data/varieties/varieties.json:5-12`, but its `crop_id` is `"corn"`. `resolveVarietyTraits(varietyId, cropId)` requires `candidate.crop_id === cropId` (`engine/crop-completion.ts:259-296`) and the live caller passes `crop.id === 'corn_early'` (`:515`). `varietiesForCrop('corn_early')` (`engine/varieties.ts:100-102`) is also empty. Therefore `varietyRecord === undefined`: the 55% disease resistance never scales the pest stress weight (`pestWeight = 1 - 0.3*(varietyRecord?.diseaseResistance ?? 0)` = 1 at `:610`), drought tolerance never scales the water weight (`:609`), and the cold-tolerance germination bonus never applies (`:528`). The harvest disease loss at `:1070-1088` uses the PEST_PROFILE `maxYieldLossPct`, not the variety trait. The +96% yield and −8-day GDD target still flow because the planting effect sets `varietyYieldFactor` and `varietyGddTarget` directly (`tools/registry-work-order-planting.ts:697-712`, consumed at `crop-completion.ts:596, 644`), so the SKU is only partially honored.

Fix: in `resolveVarietyTraits` (`engine/crop-completion.ts:259`), resolve a catalog row by id and accept `crop_id === 'corn'` when `cropId === 'corn_early'` (mirror `waterStressCropIdFor` at `engine/yield.ts:206`), and add an explicit `corn_early_95rm` engine variety entry in `engine/varieties.ts#VARIETIES` with diseaseResistance 0.55 so `varietiesForCrop('corn_early')` is non-empty. Keep the identity crop id `corn_early` untouched.

- Positive regression: plant `corn_early` with `variety:'corn_early_95rm'` → persisted stand sensitivities show reduced pest weight (diseaseResistance 0.55), gddTarget 1150, yieldPotentialFactor 0.96; realized lot disease loss is greater than a diseaseResistance 0.9 counterfactual under the same infection pressure.
- Negative regression: plant `corn_early` with `variety:'soybean_early_group_1'` → `UNKNOWN_VARIETY`/validation rejection; plant without a variety → neutral traits and gddTarget 1250; `resolveVarietyTraits('corn_early_95rm','corn')` still resolves normally.

## CE-02 — High — `ip_corn` identity-preserved premium is unreachable for naturally sourced `corn_early` seed

`SPECIALTY_PROGRAMME_TERMS.ip_corn.approvedSkuIds = ['seed-corn']` (`engine/specialty-contracts.ts:584-609`), but planting `corn_early` consumes inventory whose product id must be `seed-corn_early` (or `seed-corn_early::…`) in `resolveSeedInventory` (`tools/registry-work-order-planting.ts:226-241`), and an explicit `seedLotId` of `seed-corn` is rejected at `:752-764`. The seed identity stamps `approvedSkuId: product.id` (`engine/input-market.ts:745-746`), while `specialtyIdentityGates` calls `isApprovedSeedSku(programmeId, record.approvedSkuId)` directly with the full id (`engine/specialty-contracts.ts:772-775`); `seed-corn_early::corn_early_95rm` therefore fails the approved-SKU gate even though `seedSkuGateMet` (used at planting, `:821`) splits on `::`. `refugeRequirementForSeedProduct` also compares exact product ids (`engine/input-market.ts:1052-1056`), so refuge duties silently do not attach to `corn_early` seed lots. The sale gate enforces identity (`engine/market-system.ts:1006-1029`), so the advertised +50¢/bu IP spread cannot be earned on a normally purchased `corn_early` lot.

Fix: make `isApprovedSeedSku` and `refugeRequirementForSeedProduct` resolve the crop alias (`seed-corn_early` → `seed-corn`) before comparing, and make `specialtyIdentityGates` call `seedSkuGateMet` so both ends share one SKU-normalization rule. Do not add `seed-corn_early` as a separate approved SKU if the intent is the documented single `seed-corn` approval.

- Positive regression: order `seed-corn_early` with `variety:'corn_early_95rm'`, sign `ip_corn`, meet isolation/cleanout/off-type gates, harvest and sell → settlement includes +50¢/bu premium and no `IDENTITY_GATES_FAILED`.
- Negative regression: off-type >2% or missing cleanout → `IDENTITY_GATES_FAILED`, failed-lot discount via `failedLotPriceCents` (`specialty-contracts.ts:318-337`); a soybean lot under `ip_corn` is still rejected.

## CE-03 — High — Seven-day harvest-moisture forecast is absent for `corn_early`

`predictedHarvestMoistureFor` resolves the grain-handling profile with `entry.crop_id === stand.cropId` and no alias (`tools/registry/w3-read-tools.ts:118-126`). `grain-handling.json` has a `corn` profile but no `corn_early` profile (`catalog/data/grain-handling.json`), so the function returns `null`. `get_field_status` only emits `predictedHarvestMoisture` when this helper is non-null (`tools/registry/observability.ts:348-357`), so an agent cannot see the drydown forecast before booking the combine. The actual harvest settlement path *does* alias `corn_early` to `corn` (`engine/crop-completion.ts:821-825`), so this is a pure observability gap, not a missing physics path.

Fix: in `predictedHarvestMoistureFor` (`tools/registry/w3-read-tools.ts:118`), accept `entry.crop_id === cropId || (cropId === 'corn_early' && entry.crop_id === 'corn')`, matching `crop-completion.ts:824`.

- Positive regression: `get_field_status` on a planted `corn_early` field returns `predictedHarvestMoisture` with `enablingTool:'harvest_field'` and a `pct` derived from the corn profile's 30–35% maturity and 0.5–0.8%/day drydown.
- Negative regression: a `cover_mix` or `potato` stand still returns no grain-moisture forecast; a `corn` field is unchanged.

## CE-04 — High — No RMA or prevented-planting coverage for `corn_early`, despite a non-RMA final-planting day

`FINAL_PLANTING_DAYS.corn_early = 155` sits in `NON_RMA_FINAL_PLANTING_DAYS` (`engine/timing-curves.ts:721-753`), and `finalPlantingCoverage` returns `void_uninsured` and applies `FINAL_PLANTING_VOID_FACTOR = 0.7` at settlement (`crop-completion.ts:507-514`, `timing-curves.ts:782-795`). But `buy_crop_insurance` rejects any crop not in `RMA_CROP_PROFILES` (only `corn`, `soybean`) at `tools/registry/insurance.ts:69-76`; `createInsurancePolicy` sets no `finalPlantingDay`/`harvestPriceCentsPerBu` for an unknown crop (`engine/insurance-engine.ts:113-139`); `RMA_CROP_PROFILES` has no `corn_early` row (`engine/calibrated-finance.ts:132-159`). Insuring `corn` instead would not match planted `corn_early` acres at year-end. A failed or prevented `corn_early` crop therefore has no defined insurance or fallback payout path, while the late-planting penalty still fires.

Fix: add a documented `corn_early` RMA profile (finalPlantingDay 155, APH derived from 195 bu/ac × 0.96, preventedPlantingFactor from the published band) to `RMA_CROP_PROFILES`, and make `FINAL_PLANTING_DAYS.corn_early` derive from it so the insurance and planting-settlement authorities agree. If a product decision intentionally leaves the hybrid uninsurable, publish a state-derived `NO_INSURANCE_PATH` notice with an explicit feed/contract fallback in `get_field_status` rather than leaving a silent gap.

- Positive regression: `buy_crop_insurance crop=corn_early` succeeds before day 74 with a 155 final-planting day; a timely reported prevented-planting loss settles a capped indemnity once.
- Negative regression: planting after day 155 without override still voids coverage and applies the 0.7 factor; a second claim in the same year is rejected (`settledYear` guard).

## CE-05 — Medium — `corn_early_95rm` is not discoverable from the tool surface

`varietiesForCrop('corn_early')` (`engine/varieties.ts:100`) and `varietiesForCropFromCatalog(catalog,'corn_early')` (`catalog/varieties.ts:41-46`) both return empty because the catalog SKU has `crop_id:'corn'`. `rankVarietiesCanonical({cropId:'corn_early', catalog})` therefore publishes no SKU in `plant_field` result data (`tools/registry-work-order-planting.ts:1091-1098`), and the `UNKNOWN_VARIETY` "available" list (`:523-527`) omits it. The ordering path only accepts it via an explicit crop-alias exception (`tools/registry/inputs.ts:94-97`). An agent must guess the literal id to obtain the −8-day/96%/55%/−4% traits.

Fix: register a `corn_early` variety row (or alias in `varietiesForCropFromCatalog` and `varietiesForCrop`) so `rankVarietiesCanonical` and the rejection "available" list expose `corn_early_95rm` for `cropId:'corn_early'`.

- Positive regression: `plant_field crop=corn_early` result `rankedVarieties` contains `corn_early_95rm` with `expectedYieldFactor` reflecting 96% and the −8-day maturity.
- Negative regression: `variety:'corn-105rm'` on a `corn_early` planting remains rejected as a crop mismatch (only the documented corn alias is allowed).

## CE-06 — Medium — Frost escape is stage-exempt but not quantified for the agent

The frost-kill gate only runs for stands whose `stage` is not `mature` (`engine/agronomy.ts:1110-1115`), and `corn_early` reaches maturity earlier because its gddTarget is 1250 (vs `corn` 1425, `catalog/data/crops/*.json`). This makes the shorter-season escape real. However `hardinessThresholdC` is keyed only by crop id and returns 0 °C for both `corn` and `corn_early` (`agronomy.ts:183-195`), so a non-mature early hybrid is killed at the same `frostKillFactor` ramp as full-season corn (`timing-curves.ts:209-224`). `get_field_status` publishes `predictedFloweringDay` (`observability.ts:303`) but no predicted maturity day or frost-escape margin; microclimate/frost-pocket data lives in a separate `get_field_microclimate` tool (`tools/registry/quotes.ts:843-926`).

Fix: publish `predictedMaturityDay = plantingDay + round(gddTarget / CALIBRATED_DAILY_GDD)` and a seeded local `frostEscapeMarginDays` in `get_field_status` (reusing `frostPocketOffsetForProfile`), and optionally stage-grade hardiness so grain-fill stands gain a small buffer. Keep the mature-stage exemption.

- Positive regression: a `corn_early` stand planted day 105 shows maturity ≈ day 209 and a positive margin against a day-240 frost, while a `corn` stand planted the same day shows a negative margin.
- Negative regression: late-planted `corn_early` (e.g. day 155) shows a negative margin and a frost-risk warning; mature stands are still exempt from the kill gate.

## CE-07 — Medium — Catalog planting/harvest windows are validated but never enforced or exposed

`corn_early.json` declares a planting window Apr 10–May 25 and harvest window Sep 5–Oct 15, but `cropCalendarWindow` and `withinPlantingWindow` (`catalog/crops.ts:178-201`) have no live callers. `get_crop_guide` publishes stages and `ZONE_GDD_TARGETS` only (`tools/registry/observability.ts:787-824`), not the window. The live window shown to the agent is `plantingWindowsForCrop` (`tools/work-order-planning.ts:146-185`), derived from calibrated slopes and `FINAL_PLANTING_DAYS`, not from the catalog. The earlier Apr 10 opening and earlier Sep 5 harvest — the commercial point of the hybrid — are therefore not agent-visible as such.

Fix: include `planting.window`, `optimal_window`, and `harvest.window` (converted with `cropCalendarWindow`) in `get_crop_guide` for the requested crop, and add a non-blocking `outside_catalog_window` warning in `plant_field`/`harvest_field` that cites them.

- Positive regression: `get_crop_guide crop=corn_early` returns start/end run days 71/146 (planting) and 250/290 (harvest) alongside the corn comparison.
- Negative regression: `get_crop_guide crop=soybean` returns soybean's own windows; an unknown crop returns an empty/zero window rather than corn's.

## CE-08 — Low — Test-weight profile lookup lacks the `corn_early` alias

`grainTestWeightBand` matches `candidate.crop_id === cropId` only (`engine/crop-quality.ts:864-882`), so `corn_early` falls back to `FALLBACK_GRAIN_TEST_WEIGHT_LB = 56` (`:850`). Today that equals the corn profile's 56 lb/bu, so the lot is correct by coincidence; a future change to the corn profile would silently diverge for the hybrid. Test weight is stored on the lot and used by `harvestGrade` (`crop-completion.ts:1151, 1176-1181`).

Fix: route `grainTestWeightBand` through `marketCrop(cropId)` (`engine/markets.ts:523`) or share the `crop-completion.ts:824` alias.

- Positive regression: `grainTestWeightBand('corn_early', q)` equals `grainTestWeightBand('corn', q)` for every q in [0,1].
- Negative regression: `grainTestWeightBand('soybean', q)` still uses the 60 lb/bu profile.

## CE-09 — Low — `specialtyCropEconomicsBand` has a `corn_early` entry but no live caller

`SPECIALTY_BAND_SPREAD.corn_early = {yieldSpread:0.12, costSpread:0.08}` (`engine/crop-quality.ts:654-672`) is consumed only by `specialtyCropEconomicsBand` (`:675`), which has no callers in `src/`. Real price settlement uses `settledLotPriceCents` (`engine/market-sale-paths.ts:108`) and the live `marketCrop` alias, so this is advisory-only drift, not a dead money loop.

Fix: either expose the band through `get_crop_guide`/`get_profit_levers` as the documented estimate for `corn_early`, or remove the dead entry and document that settlement is authoritative.

- Positive regression: a reader tool shows the p10/p50/p90 band for `corn_early` derived from the 195 bu/ac ceiling and 460¢/bu spot.
- Negative regression: no sale path reads caller-supplied spread values; settlement remains `settledLotPriceCents`.

## CE-10 — Low — Named stress helpers are unwired; live stress uses other channels

`yield.ts#nitrogenStressFactor` (`engine/yield.ts:97`), `yield.ts#waterStressFactor` (`:89`) and `soil.ts#nitrogenStress` (`engine/soil.ts:741`) have no callers. Live nitrogen stress flows through `nutrientSufficiency` inside `applyCropNutrientUptake` (`engine/crop-nutrients.ts:234`, consumed at `agronomy.ts:1301-1303`) and live water stress through the Ky/ET channel `etDeficitYieldFactor` (`engine/yield.ts:262`, called at `agronomy.ts:132`) with the `corn_early → corn` alias at `yield.ts:206`. The helpers are not wrong, but the prompt's named symbols are not the live loop.

Fix: either route the named helpers into the agronomy quality channel (single source) or mark them explicitly advisory in documentation and remove duplicated stress formulas.

- Positive regression: low soil N lowers `cropNutrients.nutrientQuality` for a `corn_early` stand; high ET deficit lowers the water channel via Ky=0.4 at vegetative and 1.5 at flowering.
- Negative regression: changing only `yield.ts#nitrogenStressFactor` does not alter a run (proving it is advisory unless wired).

## Summary of fixes by file

| File | Findings |
|---|---|
| `src/farmbench/engine/crop-completion.ts` | CE-01 |
| `src/farmbench/engine/varieties.ts` | CE-01, CE-05 |
| `src/farmbench/catalog/varieties.ts` | CE-05 |
| `src/farmbench/engine/specialty-contracts.ts` | CE-02 |
| `src/farmbench/engine/input-market.ts` | CE-02 |
| `src/farmbench/tools/registry/w3-read-tools.ts` | CE-03 |
| `src/farmbench/engine/calibrated-finance.ts`, `tools/registry/insurance.ts`, `engine/insurance-engine.ts` | CE-04 |
| `src/farmbench/tools/registry/observability.ts` | CE-06, CE-07 |
| `src/farmbench/catalog/crops.ts`, `tools/work-order-planning.ts` | CE-07 |
| `src/farmbench/engine/crop-quality.ts` | CE-08, CE-09 |
| `src/farmbench/engine/yield.ts`, `engine/soil.ts` | CE-10 |
