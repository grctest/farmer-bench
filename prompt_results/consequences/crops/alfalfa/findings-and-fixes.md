# Findings and fixes — alfalfa

All findings are **source-verified** unless noted; catalog values are **committed-artifact**. Nothing here was **runtime-probed**. Severity per the shared contract: Critical (state corruption, harness crash, money mint, core-loop blocker), High (major missing consequence, exploitable bypass, material compliance or valuation failure), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Resolved since prior audit

Prior report: `prompt_results/consequences/crops/alfalfa/` (historical only, not current truth).

| Prior id | Prior claim | Current status | Implementing symbol / evidence |
|---|---|---|---|
| F1 (High) | Unharvested alfalfa writes no carry-over marker | **Still open** | `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` still lists only `pumpkin` and `dry_bean` (`field-history.ts:689-693`); `unharvestedCarryoverFitnessFactor` therefore returns 1 for an alfalfa successor. Re-reported as M7. |
| F2 (Medium) | Stand-age decay priced into NAV but no cut-window deadline alerts | **Still open** | `src/farmbench/engine/forage.ts#forageAlerts` has no cut-window member; `src/farmbench/engine/observe-alerts.ts` has canola-only crust deadlines. Re-reported as M8. |
| F3 (Low) | Catalog price vs stand-age value drift, "no numeric contradiction found" | **Still open, now with a numeric contradiction** | Source is 8%/yr (`crop-quality.ts:597`) while `lat.md/crop-operations.md` says 12%/yr; hay sells on an 18¢/kg basis against the 15,000¢/t catalog. Re-reported as M3 and M6. |

No prior finding is resolved by current source.

---

## Critical

### C1 — A zoned alfalfa stand is destroyed by its first harvest

- **Where:** `src/farmbench/engine/crop-zones.ts#harvestZone` (`crop-zones.ts:1432-1480`). The non-flower branch executes `const { cropStand: _removed, standStatus: _status, ...rest } = candidate; return { ...rest, standStatus: 'fallow' }`.
- **Caller chain:** `harvest_field` → `createHarvestWorkOrder` → `createZonedHarvestWorkOrder` (`registry-work-order-harvest.ts:258-263`, because every opening field has zones from `scenario.ts:729-750`) → `applyZoneDECommit` (`crop-zone-commit.ts:1006-1119`) → `harvestZone`.
- **Persisted before/after:** before, `zone.cropStand` holds `plantingYear`, `gddAccrued`, `cumulativeQuality`, `cutIndex`, valuation; after, `cropStand` is absent and `standStatus: 'fallow'`. No regrowth, no second cut, no stand age, no perennial NAV, no year-boundary inheritance.
- **Ledger/NAV effect:** the zone stand leaves the NAV computation entirely (it was already zero in the perennial bucket because of H2); no ledger posting records the loss.
- **Evidence class:** source-verified.
- **Exact fix:** in `harvestZone`, give perennial stands the same regrowth branch as `applyHarvestFieldChanges` (`crop-completion-harvest.ts:429-451`): keep `cropStand` with `stage:'planted'`, `gddAccrued:0`, `dailyQuality:1`, `cumulativeQuality:1`, `biologicalYieldPerAcre:0`, `soilNutrientUptakeKgHa` zeroed, `qualityAccumulator:null`, `qualityHistory:[]`, `cutIndex:(stand.cutIndex ?? 0)+1`, `standStatus:'active'`, and only fall to `fallow` for annual stands (or when a perennial's `standLifeYears` is exhausted). Add a cut suffix (e.g. `-cut<cutIndex>`) to the zone lot id so repeat cuts cannot collide.
- **Negative regression:** seed alfalfa on a zoned field, harvest zone 1 at maturity, assert `zone.cropStand` still exists with `cutIndex` incremented and that a second harvest after another 1,000 GDD mints a distinct lot.
- **Positive regression:** seed an annual crop (corn) on a zoned field, harvest, assert `standStatus === 'fallow'` and `cropStand` absent (annual behaviour unchanged).
- **Bypass note:** today the fallow zone can be re-seeded the same year, which resets stand age to 1 and lets repeated cut-and-replant avoid age decay entirely while taking several cuts per year at full quality.

---

## High

### H1 — Winterkill does not exist: late seeding cannot thin or kill a stand

- **Where:** absence across `src/farmbench/**`; no `winterkill`/`winter_kill` symbol. The only late-seeding term is `src/farmbench/engine/crop-quality.ts#alfalfaEstablishmentFactor` `lateFactor = max(0.8, 1-(day-250)*0.005)` (`crop-quality.ts:587-591`), and it is applied only on the whole-field path (`crop-completion.ts:1066-1072`).
- **Caller chain:** plant completion only; no Night/weather pass reads cold-fall exposure for a stand.
- **Persisted before/after:** none; a stand seeded Sep 10 in a cold fall keeps its full `cropStand` into spring.
- **Ledger/NAV effect:** none; the prompt's central multi-year risk has no price.
- **Evidence class:** source-verified absence.
- **Exact fix:** add a winter-hardening/kill seam to the agronomy Night pass (e.g. `src/farmbench/engine/winter-survival.ts#winterKillFractionForStand` driven by fall GDD since planting, stand age and minimum soil temperature, called from `agronomy.ts#createAgronomySystem` at day 365 night), persist a bounded `winterKillPct` on `CropStand`, fold it into the next season's `cumulativeQuality`/population and publish a field-status alert with `harvest_field`/`plant_field replant` as the enabling tools. Do not invent a catalog rate: register the constant in `catalog/data/realism/calibration.json` with `estimate/low` provenance.
- **Negative regression:** seed on Sep 10 with poor fall GDD, let winter pass at 730-day horizon, assert `winterKillPct > 0`, lower next-season yield and a visible alert.
- **Positive regression:** seed Aug 15 with good fall GDD, same weather, assert materially lower `winterKillPct` and no alert.

### H2 — Zoned planting gives an alfalfa stand a 1-year annual valuation

- **Where:** `src/farmbench/engine/crop-zones.ts#zoneValuationFor` (`crop-zones.ts:461-477`) returns `kind:'annual'`, `expectedCutsPerYear` (default 1), `standLifeYears: 1`, `establishmentCostCentsPerAcre: 0`; called at `crop-zones.ts:574` with `cutsPerYear = flowerCutting?.expectedCutsPerYear ?? 1`.
- **Caller chain:** `plant_field` → `createZonedPlantingWorkOrder` → `plantZone` → `createCropStand`.
- **Persisted before/after:** `zone.cropStand.valuation` is `annual/1 cut/1 year` instead of the whole-field `perennial/4 cuts/4 years/establishment cost` (`crop-completion.ts:1166-1181`).
- **Ledger/NAV effect:** `perennialStandValueCents` returns 0 (`crop-valuation.ts:75-78`), so the `perennialStands` NAV bucket never carries a zoned alfalfa stand; the day-365 expiry in `advanceFieldCrop` (`crop-completion.ts:1871-1879`) never applies.
- **Evidence class:** source-verified.
- **Exact fix:** pass the catalog crop into `zoneValuationFor` and derive `kind`, `expectedCutsPerYear` (`harvest.months.length` for per-cut crops), `standLifeYears` (perennial life) and `establishmentCostCentsPerAcre` with the same formulas as `applyPlantCompletion`; add a shared `perennialValuationTerms(crop, yieldPotentialPerAcre, referencePrice)` helper used by both paths.
- **Negative regression:** plant alfalfa on a zoned field, assert `valuation.kind === 'perennial'`, `expectedCutsPerYear === 4`, `standLifeYears === 4`, and `perennialStandValueCents > 0`.
- **Positive regression:** plant corn on a zoned field, assert `valuation.kind === 'annual'` and `standLifeYears === 1`.

### H3 — `manage_forage` cannot mow the default zoned alfalfa stand

- **Where:** `src/farmbench/engine/forage.ts#forageSourceMatches` (`forage.ts:115-124`) returns false when `field.cropStand === undefined` unless the crop is `cover_mix`; `#forageCutBlockReason` (`forage.ts:409-468`) derives `sourceAcres` from `field.cropStand ?? pastureAcres`, which is 0 for a zoned stand.
- **Caller chain:** `manage_forage action: schedule operation: mow_forage` → `forageToolEntries` → `forageCutBlockReason` → `NO_FORAGE_STAND`.
- **Persisted before/after:** none; the order is refused.
- **Ledger/NAV effect:** none; the forage enterprise path is unreachable on the default field.
- **Evidence class:** source-verified.
- **Exact fix:** resolve the stand from zone stands (`field.zones[].cropStand`) when `field.cropStand` is absent, sum eligible zone acres, and carry the zone scope into the forage record and the windrow; reject only if no zone has a matching live stand.
- **Negative regression:** plant alfalfa on a zoned field, schedule `mow_forage`, assert `OK` and a persisted windrow covering the zone acres.
- **Positive regression:** schedule `mow_forage` on a field with no alfalfa stand, assert `NO_FORAGE_STAND` and no windrow.

### H4 — Zoned harvest settlement omits the alfalfa feed-value factor and rain damage

- **Where:** `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` builds `valueFactor` from `quality.valueFactor × disease × sprout × overN × contract × pollination` (`crop-zone-commit.ts:561-567`) with no `forageMaturityFeedFactor`; `rainDamagePct: 0` is passed to `harvestQualityOverlay` (`crop-zone-commit.ts:418-432`).
- **Compare:** whole-field `applyHarvestCompletion` computes `forageFactor` for alfalfa (`crop-completion-harvest.ts:1309-1316`) and 4-day rain damage (`crop-completion-harvest.ts:779-788`).
- **Persisted before/after:** the zoned lot value per unit is higher than the same stand's whole-field lot under late/rainy conditions; no persisted feed factor or rain-damage record on the zoned lot.
- **Ledger/NAV effect:** the zoned lot mints at a higher `valueCents` than the whole-field settlement would.
- **Evidence class:** source-verified.
- **Exact fix:** compute the same `rainDamagePct` from the seeded weather path in `settleZonedHarvest`, call `forageMaturityFeedFactor` for `cropId === 'alfalfa'` (using `daysDelayed`, `cumulativeQuality`, `yearIndex - plantingYear + 1`) and multiply it into `valueFactor`; persist `forageFeedFactor`/`rainDamagePct` on the harvest report as the whole-field path does.
- **Negative regression:** harvest the same alfalfa stand late and after rain on a zoned field and on a zone-less field, assert lot values within the same bounds.
- **Positive regression:** cut on time in dry weather, assert the zoned feed factor is 1-equivalent and the lot is not discounted.

### H5 — Zoned planting skips the late-establishment and final-planting void factors

- **Where:** `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` applies `alfalfaEstablishmentFactor` (`crop-completion.ts:1066-1072`) and `finalPlantingCoverage` × `FINAL_PLANTING_VOID_FACTOR` (`crop-completion.ts:861-868`, `1056`); `createZonedPlantingWorkOrder` (`registry-work-order-planting.ts:1800-...)` → `plantZone` (`crop-zones.ts:485-601`) apply neither. The zoned booking rejects `finalPlantingOverride` as "coverage is derived from published state" (`registry-work-order-planting.ts:1824-1835`) yet never derives the penalty.
- **Persisted before/after:** `zone.cropStand.plantingFitness` and `yieldPotentialPerAcre` are unpenalized after day 250.
- **Ledger/NAV effect:** higher zoned yield potential and stand value for a late planting.
- **Evidence class:** source-verified.
- **Exact fix:** move the `lateInsuranceFactor` and alfalfa establishment factor into a shared `plantingSettlementFactors(crop, stand, field, clock)` used by both `applyPlantCompletion` and `plantZone`; the zoned path must compute the same 0.7 void and late establishment factors from persisted state.
- **Negative regression:** seed alfalfa on day 255 on a zoned field, assert `plantingFitness` carries the 0.7 void factor and `alfalfaEstablishmentFactor < 1` (dry fall).
- **Positive regression:** seed inside the Aug 10–Sep 10 window, assert no void factor.

### H6 — The forage enterprise allows one cut per field per crop-year

- **Where:** `src/farmbench/engine/forage.ts#forageCutBlockReason` refuses when `field.lastForageCutYearIndex === clock.yearIndex` or a record for the same `fieldId`/`cutYearIndex` exists (`forage.ts:443-453`); `beginForageCut` stamps `lastForageCutYearIndex`/`lastForageCutDay` (`forage.ts:535-545`). `createHarvestWorkOrder` mirrors the guard for normal harvest (`registry-work-order-harvest.ts:245-257`).
- **Caller chain:** `manage_forage mow_forage` → `createOperationWorkOrder` → scheduler completion → `applyForageWorkOrderCompletion` → `beginForageCut`.
- **Persisted before/after:** exactly one `ForageFieldRecord` per field-year; the catalog's cuts in months 5, 6, 8, 9 cannot be taken through the hay path.
- **Ledger/NAV effect:** at most one forage lot per field-year; the 4-cut `expectedCutsPerYear` valuation is unreachable.
- **Evidence class:** source-verified.
- **Exact fix:** key the guard by cutting number rather than crop-year (e.g. persist `lastForageCutYearIndex` plus `lastForageCutIndex` and allow up to `harvest.months.length` cuts at 1,000 GDD each), resetting the stand's `gddAccrued` on the mow completion (currently a mow leaves the stand at full GDD because `beginForageCut` never resets it).
- **Negative regression:** after baling cut 1, advance 1,000 GDD and mow again, assert a second windrow and lot for the same field-year.
- **Positive regression:** a fifth mow in the same year, or a mow with no thermal time since the last cut, is refused with `NO_FORAGE_STAND`.

---

## Medium

### M1 — Zone stands never receive management quality (stand age, rotation credit)

- **Where:** `src/farmbench/engine/crop-zones.ts#advanceZoneTick` sets `managementQuality: input.quality?.managementQuality ?? 1` (`crop-zones.ts:815`); `agronomy.ts:2123-2169` calls `advanceAllZones` without a `quality` object. The whole-field path folds `refinedRotationQualityFactor` and `alfalfaStandAgeFactor` into management quality (`agronomy.ts:2035-2053`).
- **Persisted before/after:** zoned `cumulativeQuality` is unaffected by stand age or the +2% rotation legacy.
- **Ledger/NAV effect:** zoned alfalfa never loses quality to age and zoned successors never gain the +2%.
- **Evidence class:** source-verified.
- **Exact fix:** build the same per-stand `managementQuality` product for each zone in `advanceAllZones` (rotation factor from the merged field/zone history plus `alfalfaStandAgeFactor`) and pass it through `quality.managementQuality`.
- **Negative regression:** year-3 zoned alfalfa stand quality is strictly below a year-1 stand under identical weather.
- **Positive regression:** a zoned corn successor after zoned alfalfa receives the +2% legume credit (unless canola).

### M2 — The 0.65 stand-age floor is unreachable

- **Where:** `alfalfaStandAgeFactor = clamp(1-(age-1)×0.08, 0.65, 1)` (`crop-quality.ts:595-598`); a perennial stand is removed at day-365 night when `yearIndex - plantingYear + 1 >= standLifeYears` (`crop-completion.ts:1871-1879`, `standLifeYears: 4` at `crop-completion.ts:1173`).
- **Consequence:** reachable factors are 1.00, 0.92, 0.84, 0.76; the floor requires age ≥ 6.
- **Ledger/NAV effect:** the documented worst-case valuation and quality are never realized; the stand is deleted before the floor matters.
- **Evidence class:** source-verified.
- **Exact fix:** either publish the floor as `0.76` for the 4-year life, or extend `standLifeYears` to a duration where the floor is reachable and document the decay rate in one catalog constant (e.g. `alfalfa_stand_life_years: 6` in `catalog/data/realism/calibration.json`) consumed by both `standLifeYears` and the displayed stand card.
- **Negative regression:** with a 730-day run the stand shows 0.84 at year 3 and the expiry notice fires before the stand is deleted.
- **Positive regression:** a fresh stand is exactly 1.00.

### M3 — Documented stand-age decay disagrees with source (12% vs 8%)

- **Where:** `lat.md/crop-operations.md` ("Alfalfa stands lose 12% per year past age one down to 0.65") against `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` (0.08 per year).
- **Evidence class:** committed-artifact (doc) vs source-verified (code).
- **Exact fix:** make the doc quote the source constant, or change the source to a published 12% with a calibration record; do not keep two numbers.
- **Negative regression:** a doc-vs-source parity check reads the constant.
- **Positive regression:** the stand card and doc show the same per-year loss.

### M4 — Wet-bale refusal is partial and has unreachable branches

- **Where:** `src/farmbench/engine/forage.ts#forageLotSaleBlockReason` (`forage.ts:319-342`) refuses on `lot.unsaleable === true`, `lot.moisturePct >= 22`, or `haySiloHeatingRisk`. `baleForage` refuses `moisturePct >= 22` at mint (`forage.ts:1015-1017`), and lot moisture never changes afterwards, so the first two branches are unreachable; only the >20% and >24 h holding branch fires. `src/farmbench/engine/crop-quality.ts#cropQualityRefusal` has no alfalfa branch (`crop-quality.ts:2321-2404`), so a `sample` alfalfa lot is discounted 15%, never refused.
- **Bypass:** `sell_spot` has no wet-bale gate; a kg-unit hay lot is not an `elevatorLot` (`markets-tool-sell-spot.ts:498-502`), so it can be sold there without the refusal.
- **Ledger/NAV effect:** a combustion-risk lot can realize cash through a second outlet.
- **Evidence class:** source-verified.
- **Exact fix:** move the wet-bale gate out of the `sell_forage` handler into `settledLotPriceCents` (or `cropQualityRefusal` for `cropId === 'hay'/'alfalfa'` with a persisted bale-moisture field), so every outlet consumes it; keep `unsaleable` but set it from the same predicate at baling/Night rather than at an unreachable moisture.
- **Negative regression:** sell a 21% moisture bale lot held 48 h through `sell_spot`, assert `WET_BALING_COMBUSTION_RISK`/`CROP_QUALITY_REFUSED` and no cash.
- **Positive regression:** a 16% dry bale sells at every outlet.

### M5 — Unit seam: alfalfa harvest lots are tonnes but hauling and direct channels assume bushels

- **Where:** the harvest lot unit is `stand.yieldUnit` = `t` (`alfalfa.json#yield_ceiling.unit` `t/ac`; `crop-completion.ts:1152-1155`). `haul_load` accepts bushel lots only (`logistics.ts:965-970`). `channelSaleUnit` defaults to `'bu'` (`direct-channels.ts:37-41`) and `market-channels.ts:594-607` skips unit validation when the channel declares no unit, which is the case for `direct_csa`/`food_hub` on alfalfa.
- **Consequence:** alfalfa tonnes cannot be hauled to the elevator; direct channels can book a tonne lot under a bushel-implied capacity and price.
- **Evidence class:** source-verified.
- **Exact fix:** derive the channel unit from the lot's catalog base-price unit when the channel does not declare one (`channelSaleUnit` fallback), declare `unit_by_crop: { alfalfa: 't' }` on the alfalfa-serving channels, and either add tonne handling to `haul_load` or publish an explicit `NON_BUSHEL_LOT` refusal with `sell_spot` as the enabling tool.
- **Negative regression:** book a tonne alfalfa lot into `direct_csa`; assert the unit resolves to `t` and capacity is charged in tonnes.
- **Positive regression:** a bushel corn lot keeps its existing unit path.

### M6 — Price and yield drift between the catalog stand and the hay loop

- **Where:** `alfalfa.json#base_price` 15,000¢/t and `#yield_ceiling` 6 t/ac against `src/farmbench/engine/forage.ts#FORAGE_CROPS.alfalfa` (`yieldKgHa: 6_000`) and `#baleForage` (`basePrice = 18` cents/kg → 18,000¢/t) (`forage.ts:1037`). `markets.ts#DEFAULT_PRICE_PROFILES.hay` is 18¢/kg.
- **Consequence:** the forage path produces ~6 t/ha (~2.4 t/ac) versus the 6 t/ac catalog ceiling, and values hay at 18,000¢/t versus the 15,000¢/t catalog authority.
- **Evidence class:** committed-artifact + source-verified.
- **Exact fix:** source the forage profile yield from the catalog ceiling (converted 6 t/ac × 2.47105 = 14,826 kg/ha) or register a deliberate harvestable fraction with provenance, and make `baleForage` read the `hay` product catalog price instead of the literal 18.
- **Negative regression:** a forage lot from one acre cannot exceed the catalog ceiling and its book value matches catalog price × mass.
- **Positive regression:** the alfalfa stand sale quote and the hay lot quote agree on the tonne basis.

### M7 — No unharvested carry-over marker for alfalfa (prior F1)

- **Where:** `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (`field-history.ts:689-693`); consumer `#unharvestedCarryoverFitnessFactor` (`field-history.ts:745-777`), folded into planting fitness at `crop-completion.ts:845-857`.
- **Consequence:** leaving alfalfa unharvested for a year carries no pathogen/weed/residue penalty into the successor.
- **Evidence class:** source-verified.
- **Exact fix:** add `alfalfa: 'unharvested_alfalfa'` to the marker table (and decide its host-group relevance), or publish an explicit design note that perennials are exempt because the stand persists.
- **Negative regression:** plant alfalfa, take no cut all year, roll over, plant alfalfa again → fitness < 1.
- **Positive regression:** cut or lawfully terminate → fitness 1.

### M8 — No cut-window, stand-expiry or winterkill alert for alfalfa (prior F2)

- **Where:** `src/farmbench/engine/forage.ts#forageAlerts` (`forage.ts:1682-1736`); `src/farmbench/engine/observe-alerts.ts` (no alfalfa handler). Stand card exposes `standAgeFactor`/`standLifeYears` (`observability.ts:1005-1018`) but nothing fires when the next cut window or the 4-year expiry is near.
- **Evidence class:** source-verified.
- **Exact fix:** add alerts derived from `alfalfaForageStageForGdd(gdd, target)` (bud/bloom = cut now), `crop.harvest.months` (next window), `valuation.standLifeYears` (expiry within N days) with `harvest_field`/`plant_field` as enabling tools and stable ids like `alfalfa:cut:<field>:<year>`.
- **Negative regression:** a stand left at bloom past the window raises the cut alert before the delay penalty.
- **Positive regression:** cutting on time clears the alert.

---

## Low

### L1 — `rake_forage` adds quality without a once-key

- **Where:** `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` rake branch (`forage.ts:1340-1351`) does `qualityPct: min(100, windrow.qualityPct + 2)` with no persisted marker. Baling and mowing are idempotent by windrow status, raking is not.
- **Evidence class:** source-verified.
- **Exact fix:** stamp `rakedYearIndex/rakedDay` (or a `rakeCount` capped at 1 per cut) on the windrow and refuse a second rake.
- **Negative regression:** replay the same rake completion twice → quality +2 once.
- **Positive regression:** a fresh windrow can rake once.

### L2 — `zoneStandPlanterParity` has no caller

- **Where:** `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (`crop-zones.ts:603-625`); repository-wide grep finds only the definition.
- **Evidence class:** source-verified.
- **Exact fix:** call it from the zoned planting commit to assert target population/depth/down-force parity (or delete it as dead code).
- **Negative regression:** a zone planted with a planter depth different from the order is refused.
- **Positive regression:** a matching zone passes.

---

## Severity summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 1 | C1 |
| High | 6 | H1–H6 |
| Medium | 8 | M1–M8 |
| Low | 2 | L1–L2 |
