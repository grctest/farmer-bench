# Findings and fixes — `alfalfa`

Source-first findings derived from current `src/` before consulting prior audits. All entries are **source-verified**; none were runtime-probed. Severity: Critical = core-loop blocker/state corruption/harness crash/money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

**Counts: Critical 0 · High 6 · Medium 6 · Low 2.**

---

## ALF-01 — High — Hay moisture gate is null on the graded crop-harvest path

**Finding.** `estimateHarvestMoisture` returns `null` for any handling class other than `grain`/`oilseed` (`engine/crop-completion.ts#estimateHarvestMoisture:374-379`). Alfalfa's `grain-handling.json` profile is `handling_class:'hay'` (`catalog/data/grain-handling.json:204-223`), so every crop cut gets `harvestMoisturePct === null`. Consequently `moistureCoupledHarvestLossPct` (`:844`), calibrated shatter (`:853-867`), `moistureDiscountCents`/`drydownMoisture` preview and the 20–30/14–16/15–18/22 hay bands never reach settlement. Rain/humidity reach a real cure gate only in the separate `manage_forage` seam.

**Fix.** In `engine/crop-completion.ts#estimateHarvestMoisture`, add a `hay` branch that reads `ideal_harvest_moisture_pct`, `safe_storage_moisture_pct`, `elevator_drying_gate_pct`, `elevator_severe_moisture_pct` and `typical_harvest_moisture_pct` for the per-cut cut date; use `estimateFieldHarvestMoistureWithHumidityPct` with weather-derived drydown/rewet for hay, and feed the result into `shatterLossFactor`/`moistureCoupledHarvestLossPct` and lot `moisturePct`. Publish the same value in `engine/observe-views.ts` harvest-moisture preview.

- **Positive regression:** plant alfalfa, wait for a dry 3-day window and cut at 15% field moisture → lot `moisturePct≈15`, no wet dock, full grade price.
- **Negative regression:** rain in the 3 days before the cut → lot moisture above 18%, `moistureCoupledHarvestLossPct` > 0 and realised price below the dry control on the same seed.

## ALF-02 — High — Wet baling ≥22% is salvage revenue, not a hard rejection

**Finding.** `engine/forage.ts#baleForage:461-484` allows a non-ready windrow with `rainHits>=2` or `qualityPct<=60` to be baled at a 0.75 moisture factor and 0.5 salvage factor, minting a saleable `hay` lot (`inventoryLotId` + provenance). Catalog `elevator_severe_moisture_pct:22` (`grain-handling.json:213`) is consumed only for `bu` grain lots (`markets-tool-sell-spot.ts:304-326`); the catalog `handling_notes` combustion warning (`:223`) has no code reader. `FORAGE_STORAGE` (`forage.ts:63-68`) has no combustion/heating state.

**Fix.** In `engine/forage.ts#baleForage`, reject `windrow.moisturePct >= 22` with a specific `WET_BALING_COMBUSTION_RISK` code and an enabling tool (`manage_forage status` / dry-down guidance); keep the windrow intact. Add a `FORAGE_STORAGE` wet-bale heating state in `advanceForageNight` that degrades quality and can void saleability above the severe band, and mirror the rejection in `tools/registry/markets.ts#sellForageEntry`.

- **Positive regression:** bale at ≤16% moisture → lot minted, no heating notice.
- **Negative regression:** bale at 24% → `WET_BALING_COMBUSTION_RISK`, no lot minted, windrow still cures; forcing `sell_forage` on such a lot is rejected.

## ALF-03 — High — Two unconnected alfalfa harvest loops

**Finding.** `harvest_field` → `applyCropWorkOrderCompletion` mints a graded `productId:'alfalfa'`, `unit:'t'` lot using `alfalfaForageQuality`, stand age and `forageMaturityFeedFactor` (`crop-completion.ts:1152-1248`). `manage_forage` → `baleForage` mints a separate `productId:'hay'`, `unit:'kg'` lot using its own `FORAGE_CROPS.alfalfa` targetMoisture 18/baseQuality 92/yieldKgHa 6000 (`forage.ts:29-36,447-559`), never reading `stand.cumulativeQuality`, `plantingYear` or `alfalfaForageQuality`. No tool or engine seam converts one into the other.

**Fix.** Unify at `engine/forage.ts#baleForage`: accept an optional `sourceLotId` (or `fieldId` + `cropStand`) and derive `qualityPct`/grade from `harvestQualityOverlay` and `alfalfaStandAgeFactor`; alternatively have `crop-completion.ts` mint the `hay` inventory row alongside the graded alfalfa lot so `sell_forage` prices the same provenance. Add a single canonical alfalfa lot id in `core/ids.ts` and assert one-to-one mapping in `state/invariants-extra.ts#assertForageState`.

- **Positive regression:** a 4th-year cut produces one hay lot whose grade reflects stand age and rain, sellable by `sell_forage` at a grade-adjusted price.
- **Negative regression:** attempting `harvest_field` and `manage_forage bale` on the same field/cut is refused as `FIELD_CROP_WORK_PENDING`; no second lot is minted.

## ALF-04 — High — `sell_forage` bypasses grade discounts and spoilage-to-price

**Finding.** `tools/registry/markets.ts#sellForageEntry:501-512` computes `pricePerKg = catalogPrice(18¢) × clamp(rfv/100,0.6,1.2)` and calls `sellSpotLot` with that engine-derived price. It never reads `lot.grade`, `GRADE_DISCOUNTS`, `settledLotPriceCents`, `storageQuality.storageLossPct` or `mycotoxinRiskIndex`. A sample-grade or badly spoiled hay lot therefore earns the same per-kg price as US No.1 for a given RFV; spoilage only shrinks quantity.

**Fix.** Route `sell_forage` through `engine/market-sale-paths.ts#settledLotPriceCents` with `grade: lot.grade`, `marketPriceCentsPerUnit: catalogPrice × rvfFactor`, `valueCents/valueCentsPerUnit` from the persisted lot, and a spoilage factor derived from `storageQuality.storageLossPct`. Reject lots above the severe moisture band.

- **Positive regression:** US No.1 hay sells at full RFV-adjusted quote; US No.2/sample sell at the published discounts.
- **Negative regression:** a rain-damaged, high-moisture lot sells visibly below the dry control on the same seed/RFV; no caller price argument can raise it.

## ALF-05 — High — Null alfalfa N credit/reference are not honored

**Finding.** `catalog/data/crops/alfalfa.json:44,84` publishes null N credit and null N reference. `engine/nutrient-demand.ts#UPTAKE_BASELINES.alfalfa:219-226` sets `includesBiologicalNitrogenFixation:true` but no `biologicalNitrogenFixationFraction`; `cropNitrogenFixationFraction:429-441` defaults to 0, so `applyCropNutrientUptake` (`crop-nutrients.ts:211-215`) debits the full 370 kg/ha gross N demand (scaled) to soil. Harvest export also debits 40 lb N/short ton (`NUTRIENT_REMOVALS.alfalfa:316-321`). Soybean by contrast carries `biologicalNitrogenFixationFraction:0.6` (`:146-147`).

**Fix.** Add `biologicalNitrogenFixationFraction: 1` (or the calibrated legume band used by `nutrient-recommendations.ts#ALFALFA_NITROGEN_CREDIT_BANDS`) to the alfalfa baseline, or make `applyCropNutrientUptake`/`applyCropNutrientUptakeToCell` zero the N soil demand when the crop catalog has both N fields null. Mirror the rule in `engine/spatial-nutrients-spray-health.ts:362`, and carry the same fraction into `settleCropNutrientsAtHarvest` export.

- **Positive regression:** alfalfa stands fix N; soil nitrate draw is ~0 and P/K uptake still reduces soil P/K across cuts.
- **Negative regression:** applying a large N application to an alfalfa field does not improve yield/grade and can trigger the existing N-burn factor; no automatic N credit appears for the following crop beyond the existing termination band.

## ALF-06 — High — Rain damage never reaches the crop-lot forage grade

**Finding.** `engine/crop-quality.ts#alfalfaForageQuality:305-327` accepts `rainDamagePct` and applies a 0.25 penalty, but its only production caller `harvestQualityOverlay:439-452` supplies only `standAgeYears`, `cumulativeQuality` and `cuttingDelayDays`. No caller passes rain damage, so rain on standing/cutting alfalfa cannot downgrade the graded lot.

**Fix.** Compute a `rainDamagePct` from pre-harvest weather (`dailyWeather`/`fieldWeather` rain in the 3 days before the cut, or `weather.precipMm` at cut time) in `crop-completion.ts` and pass it into `harvestQualityOverlay`/`alfalfaForageQuality`; also persist it on `harvestReport`.

- **Positive regression:** a dry cut earns US No.1 on the same seed where an otherwise identical rain-hit cut earns US No.2/sample.
- **Negative regression:** a 30 mm rain the day before cutting produces a lower `qualityScore` and lower settled cash, not just a lower yield.

## ALF-07 — Medium — `get_crop_guide` misreports alfalfa as a generic grain

**Finding.** `tools/registry/observability.ts#getCropGuide:774-881` returns a hard-coded generic stage list (`planted…mature`) and `ZONE_GDD_TARGETS[crop]`; it never reads `loadCropCatalog`/`findCropDefinition`, so it publishes none of alfalfa's Aug 10–Sep 10 window, `per_cut` 5/30/1000 basis, `[5,6,8,9]` cuts, 17.5 lb/ac, 0.5 stand fraction, day-250 deadline or null N fields. `isPerennialCropId` (`perennial-blocks.ts:159`) is false for alfalfa, so the `perennial` branch is absent.

**Fix.** In `getCropGuide.invoke`, resolve the crop through `context.catalog.crops` and emit `window`, `gdd{basis,base_c,upper_c,to_maturity_c_days}`, `harvest.months`, `seed_rates`, `typical_final_stand_fraction`, `nitrogen_credit/reference`, `finalPlantingDayForCrop(crop)` and the hay handling profile; use an alfalfa stage ladder (planted/establishment/vegetative/bud/bloom/dormancy).

- **Positive regression:** `get_crop_guide({crop:'alfalfa'})` returns four cuts, day 250 and the null N fields.
- **Negative regression:** `get_crop_guide({crop:'alfalfa'})` no longer returns `grain_fill` or the orchard `noMonetizationPath` text.

## ALF-08 — Medium — Stored-crop quality skips graded alfalfa lots and over-shrinks forage hay

**Finding.** `harvestQualityOverlay`'s alfalfa branch returns `quality:{...stored}` with no `storability` (`crop-quality.ts:439-452`), so `advanceStoredCropQuality:473-479` skips every `harvest_field` alfalfa lot. Conversely `baleForage` writes `storability:qualityFactor` (`forage.ts:540-554`), which the generic path turns into up to 12%/month loss (`crop-quality.ts:484-489`) on top of the advertised 0.5–4% `FORAGE_STORAGE` rate consumed by `advanceForageNight:368-382`.

**Fix.** Give alfalfa lots a hay `storageQuality` with `storability` derived from bale moisture and `advanceStoredCropQuality` a forage-specific loss curve using `FORAGE_STORAGE.monthlyLossPct` and moisture multiplier; exempt forage-seam lots from the generic grain curve (guard on `storageQuality.cropId`/`moistureKind`).

- **Positive regression:** alfalfa lots stored wet lose grade/value fast; lots stored at 14–16% in a barn lose ≈0.5%/month.
- **Negative regression:** a dry barn-stored alfalfa lot is neither frozen (skip bug) nor over-shrunk (double-count bug).

## ALF-09 — Medium — Stand age is hidden from `get_field_status`

**Finding.** `engine/observe-views.ts#projectFieldBlocks:1286-1293` publishes only `crop.id` and `crop.stage`; `stand.plantingYear`, derived stand age and `alfalfaStandAgeFactor` are never projected, although `agronomy.ts:1323-1329` consumes the decay. The agent cannot plan replacement or see the 0.65 floor trajectory.

**Fix.** Add `standAgeYears`, `standAgeFactor`, `expectedCutsPerYear`, `standLifeYears` and `cutIndex` to `FieldObservation` in `observe-views.ts` (and `get_field_status` rows in `observability.ts`), derived from `clock.yearIndex - stand.plantingYear + 1` and `alfalfaStandAgeFactor`.

- **Positive regression:** a year-3 alfalfa field reports `standAgeYears:3`, `standAgeFactor:0.84` and years remaining.
- **Negative regression:** a freshly planted field reports year 1 / factor 1 and no stale age after a cut/regrowth.

## ALF-10 — Medium — The advertised 0.65 stand-age floor is unreachable

**Finding.** `crop-quality.ts#alfalfaStandAgeFactor:301` reaches its 0.65 clamp only at `standAgeYears >= 5.375`, but the stand is removed at day 365/night of year 4 (`crop-completion.ts:1522-1529`, `agronomy.ts:734-739`, `standLifeYears:4` at `crop-completion.ts:669`). The largest realised age factor is 0.76.

**Fix.** Either extend `standLifeYears` so the floor is reachable (e.g. 6 with a yield-based voluntary termination tool), or lower the clamp threshold so the documented floor is attained at year 4 and publish the chosen horizon in `get_crop_guide`.

- **Positive regression:** a year-5 stand (if supported) produces grade/value at the 0.65 floor.
- **Negative regression:** no harvest occurs after the published stand-life night boundary, and NAV drops the expired stand exactly once.

## ALF-11 — Medium — `CONTRACT_FALLBACK_FACTOR = 0.8` is unreachable for alfalfa

**Finding.** `CONTRACT_GATED_CROPS` (`timing-curves.ts:797-802`) contains only potato/sugar_beet/pumpkin. `contractSettlementMode('alfalfa', false)` returns `'contract'` (`:813-819`), so `crop-completion.ts:953-955` always applies factor 1; `CONTRACT_FALLBACK_FACTOR:822` never touches an alfalfa lot. There is no feed-diversion or hard no-sale path for an unsold graded alfalfa lot.

**Fix.** Decide explicitly whether alfalfa is contract-gated: if so, add `'alfalfa'` to `CONTRACT_GATED_CROPS` and publish the buyer gate in `get_crop_guide`/`observe`; if not, remove the prompt-facing fallback claim and add a genuine unsold-lot outcome (feed diversion or 0.8 feed-bid sale) in `crop-completion.ts`/`sell_forage`.

- **Positive regression:** an alfalfa lot with no signed buyer settles at the published 0.8 feed-bid factor (or is explicitly diverted to feed) and posts real cash/inventory.
- **Negative regression:** a signed buyer avoids the fallback and earns the full graded quote; no cash is minted for an unsold lot.

## ALF-12 — Medium — No alfalfa bud/bloom/dormancy stages or per-cut stage identity

**Finding.** `engine/phenology.ts#CropStage:35-43` is the generic grain ladder, and `stageForGdd` maps every crop onto it. `getCropGuide.bulletin.stages` repeats it (`observability.ts:825-832`). The four-cut perennial stand resets to `planted` after each cut (`crop-completion.ts:1262-1283`) but never publishes a cut index or bud/bloom/dormancy stage.

**Fix.** Add an alfalfa-specific stage ladder in `phenology.ts#stageForGdd` keyed by `crop.gdd.basis==='per_cut'`, persist `cutIndex` on `CropStand`, and project it through `FieldObservation`/`get_crop_guide`.

- **Positive regression:** a field in month 6 cut 2 reports `bud`/`bloom` with `cutIndex:2`.
- **Negative regression:** a newly regrown stand reports `establishment`, cut 1, and no grain_fill stage ever appears for alfalfa.

## ALF-13 — Low — No alfalfa specialty programme despite `SPECIALTY_CROP_IDS`

**Finding.** `SPECIALTY_CROP_IDS` includes `alfalfa` (`catalog/crops.ts:153-162`) and `specialtyCropEconomicsBand` grades it (`crop-quality.ts:660`), but `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:584-823`) has no alfalfa programme, so no identity-preserved/premium hay contract is reachable.

**Fix.** Add an alfalfa programme with documents, approved SKU and delivery day to `SPECIALTY_PROGRAMME_TERMS`, and expose it through `markets-specialty.ts` if the premium is intended to be playable; otherwise remove alfalfa from `SPECIALTY_CROP_IDS` or document the membership as band-only.

- **Positive regression:** a qualifying alfalfa lot settles a published hay premium with cleanout/tolerance gates.
- **Negative regression:** failing the tolerance earns commodity price less discount, never the premium.

## ALF-14 — Low — Catalog reference price is not the payable quote

**Finding.** `alfalfa.json:45-49` publishes 20,000¢/t, but `sell_spot` uses `counterpartySalePriceCents` from `engine/markets.ts#BASE_PRICES_CENTS.alfalfa` = 15,000¢/t (`markets.ts:245-249`; `markets-tool-sell-spot.ts:141-151`), with `harvestPeakDay:200` missing the May/September cuts. `settledLotPriceCents` pays the lower of booked value and the grade-adjusted market quote.

**Fix.** Make the catalog `base_price` the authoritative payable reference (and derive the market base from it) or rename the catalog field to `reference_price` and document the 15,000¢/t quote. Align the market seasonal peak with `[5,6,8,9]`.

- **Positive regression:** an US No.1 lot at full yield settles at the published reference per tonne, and the seasonal peak lands in a harvest month.
- **Negative regression:** a US No.2/sample lot settles strictly below the reference after grade and reputation terms.
