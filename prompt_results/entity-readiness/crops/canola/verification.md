# Verification — canola

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. Evidence class **source-verified**; no runtime probe, no test/bun run, no live model provider.

## Method

- Read the required non-test `lat.md/` documents, root `README.md` and `CHANGELOG.md`; treated `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the implementation map.
- Confirmed the canola catalog row (`src/farmbench/catalog/data/crops/canola.json`), grain handling profile (`grain-handling.json`), equipment header scope (`equipment.json`), market channels (`markets.json`), and seed SKU (`products/seed.json`).
- Traced each prompt-named anchor to its file, symbol, export and live call sites in `src/`.
- Used the committed regression file `tests/unit/entity-readiness/crops-canola.test.ts` (CAN-01..CAN-18) only as committed-artifact confirmation, not as proof of today's runtime.

## Prompt-named source anchors

| Anchor | File | Symbol | Live / note |
|---|---|---|---|
| `catalog/crops.ts#loadCropCatalog` | yes | yes | loads `crops/canola.json` |
| `catalog/schemas.ts#CROP_IDS` | yes | yes | contains `canola` (line 52) |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | 5.5 lb/ac × 110,000 = 605,000 planted; ×0.65 = 393,250 |
| `engine/varieties.ts#VARIETIES` / `#varietiesForCrop` | yes | yes | `canola-early-1000gdd`, `canola-full-1100gdd` |
| `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | yes | yes | `canola_oil`, SKU `seed-canola`, +120¢/bu |
| `phenology.ts#createCropStand` | yes | yes | threads `vernalizationIncluded` from catalog (false) |
| `phenology.ts#stageForGdd` / `#stageForStandGdd` | yes | yes | 1,100 GDD ladder |
| `phenology.ts#advanceCropStandTick` | yes | yes | live per-day stand authority (`advanceStandDayWithClimate` is test-only) |
| `phenology.ts#predictedFloweringDayFor` | yes | yes | advisory flowering projection |
| `timing-curves.ts#PLANTING_SLOPES` | yes | yes | canola optimal day 98, 5 °C gate |
| `timing-curves.ts#plantingDateYieldFactor` | yes | yes | live when `calibratedCrop === null` |
| `timing-curves.ts#soilTemperatureGate` | yes | yes | zone planting validation + canola crust alert |
| `timing-curves.ts#FINAL_PLANTING_DAYS` | yes | yes | canola 140 |
| `timing-curves.ts#floweringHeatYieldFactor` | yes | yes | canola 30 °C threshold, 3–5%/day |
| `timing-curves.ts#CONTRACT_FALLBACK_FACTOR` | yes | yes | 0.8; canola not in discounted set (CAN-A08) |
| `yield.ts#WATER_STRESS_KY` | yes | yes | canola overall 0.95 / flowering 1.2 |
| `yield.ts#nitrogenStressFactor` | yes | yes | published curve |
| `crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | live agronomy tick |
| `crop-nutrients.ts#settleCropNutrientsAtHarvest` | yes | yes | live harvest settlement; canola removal 1.6 lb N/bu |
| `nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | canola alpha/beta shape present |
| `crop-quality.ts#rotationPathogenPressure` | yes | yes | host group `sclerotinia`, interval 2 |
| `crop-quality.ts#rotationQualityCreditEligibleSuccessor` | yes | yes | returns false for canola |
| `crop-quality.ts#canolaShatterPct` | yes | yes | 0..25% exposure curve |
| `crop-quality.ts#specialtyCropEconomicsBand` | yes | yes | canola spread 0.16 yield / 0.11 cost |
| `crop-quality.ts#grainGradeAfterStorageDays` | yes | yes | 1.5× aging for `storage_sensitive` |
| `harvest.ts#harvestToInventory` | yes | yes | integer quantity, mismatch loss, 50 lb/bu test weight |
| `harvest.ts#combineLossFromSettings` | yes | yes | concave/fan/speed loss |
| `harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | field drydown/rewet |
| `harvest-moisture.ts#moistureCoupledHarvestLossPct` | yes | yes | live in harvest completion |
| `drying.ts#safeStorageMoisture` | yes | yes | 8–10% profile |
| `drying.ts#estimateDrying` | yes | yes | dry-matter conserving output |
| `drying.ts#mycotoxinRiskIndex` | yes | yes | sample at 50 |
| `storage-logistics.ts#siloHeatingRisk` | yes | yes | oilseed gate 15% / 15 °C / 12 h |
| `storage-logistics.ts#binMixingSpoilageShare` | yes | yes | >2-pt spread |
| `storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | Night holder |
| `storage-logistics.ts#siloHeatingRiskLots` | yes | yes | no caller (CAN-A03) |
| `market-sale-paths.ts#settledLotPriceCents` | yes | yes | shared sale authority |
| `elevator.ts#buildSettlementTicket` | yes | yes | ticket lines |
| `elevator.ts#assertLotSaleable` | yes | yes | 13% severe gate → `manage_storage`/`dry_batch` |
| `tools/registry.ts#exportToolSchemas` | yes | yes | provider surface |
| `observe.ts#buildObservation` | yes | yes | observation |
| `tick.ts#runTick` | yes | yes | invariant checks |
| `ledger.ts#postLedgerEntry` | yes | yes | ledger |
| `scoring.ts#scoreFarmRun` | yes | yes | NAV/scoring |
| `state/invariants.ts#assertStateInvariants` | yes | yes | invariant hub |
| `agronomy.ts#waterStressKyDiagnostics` | yes | yes | live in observe/tool paths |
| `weather.ts#cropCoefficient` / `CROP_COEFFICIENT_STAGE_BANDS` | yes | yes | exported, live ET |
| `weather.ts#weatherYearFor` | yes | yes | exported (prior zero-caller note checked) |
| `phenology.ts#stageForStandGdd` / `solarGddModifier` | yes | yes | live |
| `phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | winter-wheat only |

## Canola catalog / policy witnesses

| Value | Source | Observed |
|---|---|---|
| ID / name | `catalog/data/crops/canola.json` | `canola` / "Canola/rapeseed (spring type)" |
| GDD base/upper/maturity | same | 5 / 30 / 1,100; `vernalization_included: false` |
| Planting window | same | Mar 15–Apr 15; optimum Apr 1–15 |
| Seed rate | same | 5.5 lb/ac (FS25 reference 7 L/ha provenance-only) |
| Final stand fraction | same | 0.65 |
| Harvest window | same | Jul 25–Aug 15, `year_offset: 0` |
| Yield ceiling | same | 60 bu/ac |
| Base price | same | 1,050¢/bu spot reference |
| Nitrogen | same | `nitrogen_reference_lb_ac: 80`, `nitrogen_credit_lb_ac: null` |
| Flags | same | `pollination_dependent`, `storage_sensitive`; `pollination_effect: fs25_boosted` |
| Rotation interval | `crop-quality.ts#ROTATION_INTERVAL_YEARS` | 2 |
| Host group | `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` | `canola: 'sclerotinia'` |
| Grain handling | `grain-handling.json` | oilseed; harvest 10–15%, ideal 8–9%, safe 8–10%, severe 13%, test weight 50 |
| Header scope | `equipment.json` `grain_header_20ft` | includes `canola` |
| Channels | `markets.json` | `spot_elevator`, `coop_contract`, `direct_csa`, `food_hub` |
| Specialty programme | `specialty-contracts.ts` | `canola_oil` / `seed-canola` / +120¢/bu |
| Pollination | `pollination-crops.ts` | canola `[0.5, 0.5]` (0.5 hives/ac, fs25_boosted) |

## lat.md references

All 16 required documents resolved: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `crops.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`, `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-domains.md`. Root `README.md` and `CHANGELOG.md` resolved.

## Summary

- Prompt-named anchors checked: 50+; all present and exported.
- Source defects re-derived: 1 High, 4 Medium, 5 Low (see [findings-and-fixes.md](findings-and-fixes.md)).
- Runtime probe: not performed (no operator authorization); `runtime-probed` claims: 0.
- Economic verification: not performed.

## Implementation verification (post-fix)

Commands were run against the current tree after implementing CAN-A01..CAN-A10. No full suite, build, golden/reference regeneration, or 365-day probe was run.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/canola-entity-audit.test.ts` | **PASS** — 18 pass, 0 fail (new CAN-A01..A10 positive/negative regressions) |
| `bun test tests/unit/entity-readiness/crops-canola.test.ts` | **PASS** — 31 pass, 0 fail (stale CAN-12 legacy-slope expectation updated to the calibrated 32–46 window and `optimalDay` 98) |
| `bun test tests/unit/final-pest-economy.test.ts` | **PASS** — 8 pass, 0 fail (pest profile selection/settlement unaffected) |
| `bunx biome check <11 touched source/test files>` | **PASS** — 0 errors; only pre-existing warnings in `observability.ts`/`observe-alerts.ts` on lines not touched |
| `bunx tsc -p tsconfig.canola-check.json --noEmit` | **PASS** — exit 0, no diagnostics (scoped to the touched files) |
| `lat check` | Repository-wide: 316 pre-existing errors (mostly other lat.md sections/tests); **no error in the edited `lat.md/crops.md` lines** |
| `bun test tests/unit/entity-readiness/crops-dry-bean.test.ts` | 19 pass, 1 unrelated pre-existing fail (`DB-08` receives `ZONE_NOT_MATURE` before the window gate in test setup) |
| `bun test tests/unit/entity-readiness/crops-sunflower.test.ts` | 29 pass, 4 unrelated pre-existing fails (`DELIVERY_REQUIRED` / lot-equality in storage/elevator tests, not touched) |
| `bun test tests/unit/entity-readiness/crops-oats.test.ts` | 28 pass, 4 unrelated pre-existing fails (mould/population-band tests, not touched) |
| `bun test tests/unit/entity-readiness/crops-sorghum.test.ts` | 22 pass, 2 unrelated pre-existing fails (Ky/storage-risk readout, not touched) |
| `bun test tests/contract-sale-gate.test.ts` | 7 pass, 1 unrelated pre-existing fail (straw residue row expectation) |
| `bun test tests/unit/engine/planting-establishment.test.ts` | 7 pass, 6 unrelated pre-existing fails (seed-lot validation / frost-risk paths) |

Additional verification notes:

- `tests/unit/engine/canola-entity-audit.test.ts` is the new regression file for CAN-A01..A10; it checks both the positive and negative side of each fix (e.g. clean canola harvest stays `diseaseFactor 1` / `diseaseGrade null`; dry canola 9% raises no heating alert; unlisted crop still returns `UNKNOWN_CROP`).
- No golden/reference artifact was regenerated. Committed scenario/reference artifacts that include canola may be stale because canola now joins `CONTRACT_DISCOUNTED_CROPS`, the calibrated planting family, and the Sclerotinia pest profile; regenerate through the normal release flow (`golden:update` / `reference:year` / `api:manifest`) as a separate step.
- `tsconfig.canola-check.json` is a scoped type-check config created for this verification (touched files only) and can be removed after review.
