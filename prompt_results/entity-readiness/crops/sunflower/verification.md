# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe or test runner was executed (the prompt explicitly
does not authorise a live dispatcher probe).

## Evidence policy

- **source-verified** — read directly from the current file on 2026-12-29.
- **committed-artifact** — existing committed tests/docs inspected but not
  re-run (e.g. `tests/unit/entity-readiness/crops-sunflower.test.ts`).
- **runtime-probed** — none; no fixed-seed dispatcher probe was executed.
- **historical** — none used to establish current status.

Fixed-seed probe configuration (recorded for a future authorised run, not
executed): seed **1**, ruleset **standard**, opening scenario **default
starting farm**, horizon **365 days** (plus a second 365-day season for the
rotation repeatability check).

## Source symbol anchors

| Anchor | File | Present | Exported | Occurrences in `src/` | Caller status |
|---|---|---|---|---|---|
| `src/farmbench/catalog/crops.ts#loadCropCatalog` | yes | yes | yes | 4 | live (loader) |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | yes | 23 | live |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes | 9 | live |
| `src/farmbench/engine/varieties.ts#VARIETIES` | yes | yes | yes | 4 | live |
| `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | yes | yes | yes | 20 | live |
| `src/farmbench/engine/phenology.ts#createCropStand` | yes | yes | yes | 10 | live |
| `src/farmbench/engine/phenology.ts#stageForGdd` | yes | yes | yes | 15 | live |
| `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | yes | 17 | live |
| `src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor` | yes | yes | yes | 10 | live |
| `src/farmbench/engine/timing-curves.ts#soilTemperatureGate` | yes | yes | yes | 5 | live |
| `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` | yes | yes | yes | 5 | live |
| `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes | yes | 3 | live (via kill gates) |
| `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | yes | yes | yes | 8 | live |
| `src/farmbench/engine/yield.ts#waterStressFactor` | yes | yes | yes | 10 | advisory only (documented) |
| `src/farmbench/engine/yield.ts#nitrogenStressFactor` | yes | yes | yes | 7 | live |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | yes | 4 | live |
| `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | yes | 3 | live |
| `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | yes | 9 | live |
| `src/farmbench/engine/crop-quality.ts#specialtyCropEconomicsBand` | yes | yes | yes | 5 | live |
| `src/farmbench/engine/harvest.ts#harvestToInventory` | yes | yes | yes | 10 | live |
| `src/farmbench/engine/harvest.ts#combineLossFromSettings` | yes | yes | yes | 5 | live |
| `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | yes | 2 | live (via calibrated wrapper) |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` | yes | yes | yes | 10 | live |
| `src/farmbench/engine/drying.ts#safeStorageMoisture` | yes | yes | yes | 12 | live |
| `src/farmbench/engine/drying.ts#estimateDrying` | yes | yes | yes | 8 | live |
| `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` | yes | yes | yes | 23 | live |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` | yes | yes | yes | 5 | live |
| `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | yes | 21 | live |
| `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | yes | 3 | live |
| `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | yes | 3 | live |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 | live |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | 13 | live |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 | live |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 | live |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 | live |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 | live |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 | live |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 | live |
| `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | yes | 11 | live |
| `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual` | yes | yes | yes | 2 | live (internal caller) |
| `src/farmbench/engine/weather.ts#cropCoefficient` | yes | yes | yes | 3 | live |
| `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS` | yes | yes | yes | 2 | live |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 94 | live |
| `src/farmbench/engine/weather.ts#weatherYearFor` | yes | yes | yes | 1 | **zero-caller (F-10)** |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | 2 | live |
| `src/farmbench/engine/phenology.ts#solarGddModifier` | yes | yes | yes | 2 | live |
| `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | yes | 7 | live |
| `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` | yes | yes | yes | 1 | **test-only (F-10)** |
| `src/farmbench/engine/phenology.ts#advanceCropStandTick` | yes | yes | yes | 9 | live |
| `src/farmbench/engine/bees.ts#pollinationFactor` | yes | yes | yes | 33 | live |
| `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor` | yes | yes | yes | 4 | live |

Additional prompt-named anchors verified in prose: `findCropDefinition`
(`catalog/crops.ts`), `MULCH_BONUS_CROPS` (`timing-curves.ts`),
`ROTATION_INTERVAL_YEARS` and `refineRotationQualityFactor`
(`crop-quality.ts`), `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts`),
`ROTATION_PATHOGEN_HOST_GROUPS` (`crop-quality.ts`), `sclerotiniaHarvestSettlement`
(`crop-completion-harvest.ts`), `headerCoversCrop` (`machinery.ts`),
`assertLotSaleable` (`elevator.ts`), `CONTRACT_FALLBACK_FACTOR` and
`CONTRACT_DISCOUNTED_CROPS` (`timing-curves.ts`), `settledLotPriceCents`
(`market-sale-paths.ts`), `cropSaleRedirectFor` (`market-sale-redirect.ts`).

## Source files read

- `src/farmbench/catalog/crops.ts`, `schemas.ts`, `seed-populations.ts`,
  `data/crops/sunflower.json`, `data/grain-handling.json`,
  `data/markets/markets.json`, `data/equipment.json`, `data/products/seed.json`,
  `data/realism/seed_skus.json`
- `src/farmbench/engine/phenology.ts`, `agronomy.ts`, `agronomy-field-weather.ts`,
  `bees.ts`, `pollination-crops.ts`, `crop-completion.ts`,
  `crop-completion-harvest.ts`, `crop-zone-commit.ts`, `crop-zones.ts`,
  `crop-confidence.ts` (via callers), `yield.ts`, `timing-curves.ts`,
  `crop-nutrients.ts`, `nutrient-demand.ts`, `nutrient-recommendations.ts`,
  `fertilizer.ts`, `crop-quality.ts`, `harvest.ts`, `harvest-moisture.ts`,
  `drying.ts`, `storage-logistics.ts`, `market-sale-paths.ts`, `markets.ts`,
  `elevator.ts`, `market-system.ts`, `crop-valuation.ts`, `scoring.ts`,
  `state/invariants.ts`, `ledger.ts`, `observe-views.ts`, `observe-alerts.ts`,
  `wildlife.ts`, `pests.ts`, `crop-kill-gates.ts`, `soil.ts`, `soil-grading.ts`,
  `tillage-policy.ts`, `machinery.ts`, `calibrated-finance.ts`,
  `specialty-contracts.ts`, `market-sale-redirect.ts`, `direct-channels.ts`,
  `weather.ts`, `state/types.ts`, `crops.ts` (catalog loader)
- `src/farmbench/tools/registry.ts` and registry modules: `observability.ts`,
  `field-work.ts`, `registry-work-order-planting.ts`,
  `registry-work-order-harvest.ts`, `registry-work-orders.ts`,
  `market-channels.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`,
  `logistics.ts`, `storage.ts`, `harvest-gates.ts`, `work-order-planning.ts`
- `src/farmbench/tools/livestock/apiary.ts`,
  `registry-apiary-contracts.ts`, `registry-apiary-upkeep.ts`
- `src/farmbench/core/units.ts`, `core/calendar.ts`
- Tests inspected (not run): `tests/unit/entity-readiness/crops-sunflower.test.ts`,
  `tests/unit/engine/phenology.test.ts`

## `lat.md` documents read

- `lat.md/crops.md`
- `lat.md/crop-operations.md`
- `lat.md/catalog.md`, `lat.md/catalog-domains.md`
- `lat.md/land-water.md`
- `lat.md/weather.md`
- `lat.md/nutrient-herd-detail.md`
- `lat.md/scheduler.md`, `lat.md/machinery-labor.md`
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`
- `lat.md/flowers.md` (sunflower vs sunflower_flowers boundary)
- `lat.md/spatial-realism.md` (bird-damage exposure note)
- Root `README.md`, `CHANGELOG.md` (checked for current-state statements)

Explicitly not used for current status: `plans/`, `deferred/`, older
`agent-readiness*` and `code-quality*` reports, or prior audit folders.

## Documentation-vs-source deltas

| Doc claim | Current source | Class |
|---|---|---|
| `crops.md` says `waterStressFactor` advisory; live Ky path | matches | source-verified |
| `crops.md` says final stand applied | matches current `applyPlantCompletion` | source-verified |
| SC15 `fs25_boosted` mapped to 0.5 sensitivity | matches `pollination-crops.ts` | source-verified |
| `marketing-channels.md` says only genuine bushel math converts | `sell_spot` does; direct/specialty skip (F-02) | source-verified |
| `lat.md` harvest window / year_offset | window not enforced for year-0 | source-verified |

## Summary counts

- Prompt source anchors checked: **51**
- Missing anchors: **0**
- Zero-caller anchors: **2** (`weatherYearFor`, `advanceStandDayWithClimate`)
- Unexported anchors named by the prompt: **0**
- `lat.md` reference files unresolved: **0**
- Runtime probes performed: **0** (configuration recorded above)
- Open findings: **12** (F-01..F-12)

## Verdict provenance

Overall verdict **Partially functional**: the sunflower loop is technically
mostly wired (13 stages: 4 fully functional, 8 partially functional, 1 not
verifiable without a run), but the High findings mean it is not yet safe to
call fully functional. Technical support and economic viability are reported
separately in [README.md](README.md).


---

## Post-implementation verification (2026-12-29)

Commands actually run after the fixes:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/crops-sunflower-impl.test.ts` | 20 pass, 0 fail (F-01..F-12 regressions) |
| `bun test tests/unit/entity-readiness/crops-sunflower.test.ts -t SF-02` | 3 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crops-sunflower.test.ts` | 32 pass, 1 fail: the sole failure is the legacy SF-01 "recordless lot bit-identical" assertion because the shared tree now stamps night storage accounting fields (`lastNightStorageOrdinal`, `stagedExposure`, etc.); all 3 SF-02 tests pass after their lots were moved to the elevator to respect the shared physical-delivery rule; SF-04 passes with the new oil/FFA sample values |
| `bunx biome check <touched files>` | 0 errors, 4 pre-existing shadow warnings |
| `bunx lat check` | 329 pre-existing repo-wide paragraph-length errors; none introduced in `lat.md/livestock.md` |
| `bun run types` | environment-limited: `tsc --noEmit` did not finish within a 240 s timeout and was terminated; bun test compilation + biome check passed on all touched files |

Implementation status per finding is recorded in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-post-audit).
The fixed-seed runtime probe originally proposed by this report was not run;
verification is by targeted unit/regression tests and direct tool invocation.
