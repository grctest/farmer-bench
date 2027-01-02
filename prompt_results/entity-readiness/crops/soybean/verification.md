# Verification

Static re-verification on 2026-12-28/29 against the current `src/` and
`lat.md/` tree. No runtime probe was run; only `source-verified` claims are
made.

## Evidence classes used

- `source-verified`: symbol exists, is exported where expected, and has a
  production caller (or is an intentional read-only constant) in the current
  tree.
- `committed-artifact` / `historical`: not relied on for current status.
- `runtime-probed`: none. No fixed-seed dispatcher run, `bun test`, check
  chain or live provider call was executed.
- Fixed context (for any follow-up probe): seed to be fixed by the operator;
  ruleset `standard`; opening scenario `single` (1 m cells, zones + grid,
  two opening zones per field); horizon 365 days.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/catalog/crops.ts#loadCropCatalog` | yes | yes | yes | 4 |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | yes | 23 |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes | 11 |
| `src/farmbench/engine/varieties.ts#VARIETIES` | yes | yes | yes | 4 |
| `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` | yes | yes | yes | 22 |
| `src/farmbench/engine/phenology.ts#createCropStand` | yes | yes | yes | 10 |
| `src/farmbench/engine/phenology.ts#stageForGdd` | yes | yes | yes | 15 |
| `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | yes | 17 |
| `src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor` | yes | yes | yes | 10 |
| `src/farmbench/engine/timing-curves.ts#soilTemperatureGate` | yes | yes | yes | 5 |
| `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_DAYS` | yes | yes | yes | 5 |
| `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | yes | yes | yes | 8 |
| `src/farmbench/engine/yield.ts#waterStressFactor` | yes | yes | yes | 10 (advisory) |
| `src/farmbench/engine/yield.ts#nitrogenStressFactor` | yes | yes | yes | 7 |
| `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | yes | 9 |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | yes | 4 |
| `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake` | yes | yes | yes | 3 |
| `src/farmbench/engine/harvest.ts#harvestToInventory` | yes | yes | yes | 10 |
| `src/farmbench/engine/harvest.ts#combineLossFromSettings` | yes | yes | yes | 5 |
| `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` | yes | yes | yes | 2 |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` | yes | yes | yes | 10 |
| `src/farmbench/engine/drying.ts#safeStorageMoisture` | yes | yes | yes | 12 |
| `src/farmbench/engine/drying.ts#estimateDrying` | yes | yes | yes | 9 |
| `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` | yes | yes | yes | 51 |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` | yes | yes | yes | 5 |
| `src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | yes | 3 |
| `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | yes | 37 |
| `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | yes | 3 |
| `src/farmbench/engine/crop-quality.ts#specialtyCropEconomicsBand` | yes | yes | yes | 5 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | yes | 11 |
| `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual` | yes | yes | yes | 2 (internal only — SB-07) |
| `src/farmbench/engine/weather.ts#cropCoefficient` | yes | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 96 |
| `src/farmbench/engine/weather.ts#weatherYearFor` | yes | yes | yes | 1 (declaration only — SB-06) |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | 2 |
| `src/farmbench/engine/phenology.ts#solarGddModifier` | yes | yes | yes | 2 |
| `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | yes | 7 |
| `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` | yes | yes | yes | 1 (test-only caller — SB-05) |

## Source files cited

All 28 source files named by the prompt are present:

`catalog/crops.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`,
`engine/agronomy.ts`, `engine/crop-completion.ts`,
`engine/crop-completion-harvest.ts`, `engine/crop-nutrients.ts`,
`engine/crop-quality.ts`, `engine/drying.ts`, `engine/elevator.ts`,
`engine/harvest-moisture.ts`, `engine/harvest.ts`, `engine/ledger.ts`,
`engine/market-sale-paths.ts`, `engine/nutrient-demand.ts`,
`engine/observe-alerts.ts`, `engine/observe.ts`, `engine/phenology.ts`,
`engine/scoring.ts`, `engine/specialty-contracts.ts`,
`engine/state/invariants.ts`, `engine/storage-logistics.ts`, `engine/tick.ts`,
`engine/timing-curves.ts`, `engine/varieties.ts`, `engine/weather.ts`,
`engine/yield.ts`, `tools/registry.ts`, `tools/registry/observability.ts`.

## Findings re-check (source-verified)

| Finding | Verification performed | Result |
|---|---|---|
| SB-01 zoned vs calibrated planting | read `crop-zones.ts#plantZone`, `crop-completion.ts`, `timing-curves.ts`, `scenario.ts` (opening zones), `registry-work-order-planting.ts` (zone branch) | confirmed |
| SB-02 harvest window gate | read `tools/harvest-gates.ts#harvestWindowBlock` crop filter | confirmed |
| SB-03 standing shatter unconsumed | `rg` for `stand.shatterPct` / `shatterPct` in harvest settlement; only `phenology.ts` and `observe-alerts.ts` found | confirmed |
| SB-04 sprout wheat-only | read sprout blocks in `crop-completion-harvest.ts` and `crop-zone-commit.ts` | confirmed |
| SB-05 dead wrapper | `rg advanceStandDayWithClimate src tests` — test only | confirmed |
| SB-06 dead weather helper | `rg weatherYearFor src tests` — declaration only | confirmed |
| SB-07 ET counterfactual not published | `rg etWaterQualityCounterfactual src` — only agronomy.ts | confirmed |
| SB-08 advisory soil-temp gate | read `plantingSeedbedAssessment` and `validateZonePlant` | confirmed |
| SB-09 replant target drift | 140,000 × 0.875 = 122,500 vs `REPLANT_TRIGGERS.soybean.targetPlantsPerAcre = 135,000` | confirmed |
| SB-10 duplicate variety authority | `varieties.ts` vs `varieties.json`; guide lists engine only | confirmed |

## lat.md references

All 16 prompt-named docs are present and non-empty: `tool-catalog.md`,
`tool-plumbing.md`, `tools.md`, `crops.md`, `crop-operations.md`,
`catalog.md`, `catalog-domains.md`, `land-water.md`, `weather.md`,
`nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`,
`marketing-channels.md`, `events-markets.md`, `finance.md`,
`tool-domains.md`. Root `README.md` and `CHANGELOG.md` were also read. No
`plans/` or `deferred/` files were used for status.

## Runtime behaviour summary

- **Not re-probed** for every stage. Therefore the overall verdict is
  `Partially functional` on source evidence only: the core loop exists, but
  the SB-01/SB-02/SB-03 source defects are material and the economic result
  remains unverified.


## Implementation verification (2027-01-02)

Runtime checks re-run after the SB-01..SB-10 fixes landed. All commands were
run from the repo root. Unrelated pre-existing failures in the shared working
tree are listed with their evidence.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/crops-soybean-impl.test.ts` | 11 pass / 0 fail (new SB-01..SB-04, SB-07, SB-09, SB-10 regressions) |
| `bun test tests/unit/entity-readiness/crops-soybean.test.ts tests/unit/agent-readiness-v6-planting-window-farmer.test.ts` | 19 pass / 0 fail (the legume-N test now derives exported N from the actual harvested yield; the replant target expectations are 122,500) |
| `bun test tests/unit/engine/zoned-harvest-parity.test.ts` | 8 pass / 2 fail — unrelated pre-existing dry-bean sclerotinia/bloom-spray failures; the soybean shatter test was updated and passes |
| `bun test tests/unit/engine/chunk-t2-windows.test.ts` | 6 pass / 4 fail — pre-existing legacy-slope/corn/17-crop assertions in the shared tree |
| `bun test tests/unit/engine/crop-zones.test.ts tests/unit/engine/planting-establishment.test.ts` | 21 pass / 6 fail — crop-zones file passes; planting-establishment fails on pre-existing `order_input` VALIDATION_ERROR |
| `bun test tests/unit/w2-soil-timing.test.ts tests/unit/entity-readiness/crops-potato-impl.test.ts` | 23 pass / 0 fail |
| `bunx biome check --write src/farmbench/engine/crop-zones.ts src/farmbench/engine/harvest-gate-rules.ts src/farmbench/engine/crop-completion-harvest.ts src/farmbench/engine/crop-zone-commit.ts src/farmbench/tools/registry/observability.ts src/farmbench/engine/phenology.ts src/farmbench/engine/timing-curves.ts` | 0 errors (pre-existing warnings only) |
| `lat check` | 328 pre-existing repo-wide errors; the edited `lat.md/engine-support.md` line adds none |

Probe output confirming the fixed behaviour:

- SB-01 zoned `plantZone` at Jan 150/156 fitness 1 (potential 59.5), Jan 167
  fitness 0.948 × 0.7 void, Jan 182 0.768 × 0.7 void.
- SB-02 `harvestWindowBlock` for soybean: Sep 10 and Dec 1 return
  `OUTSIDE_HARVEST_WINDOW`; Oct 1/20 and Nov 15 return null.
- SB-03 `harvestShatterFactor` for soybean at 13% moisture: same-day 1, 30-day
  delayed 0.88 (equals the 12% persisted standing shatter).
- SB-04 a 20%-moisture / 10-delayed-day soybean harvest persists
  `sproutDamagePct = 12` and grade `sprout_damaged`; a 12% / 0-day lot is 0.
- SB-09 `REPLANT_TRIGGERS.soybean.targetPlantsPerAcre` = 122,500 =
  `seedPopulationForCrop(soybean).finalStandSeedsPerAcre`.
- SB-10 `get_crop_guide('soybean')` lists all three canonical varieties
  (`soybean-2.0mg`, `soybean-2.8mg`, `soybean_early_group_1` at GDD 1128 /
  yield 0.97).
