# Verification

Source verification on 2026-12-29 against the current `src/`, `lat.md/` and
catalog tree. **No runtime probe** (no fixed-seed dispatcher run, no `bun test`,
no live model provider). All claims are `source-verified` unless labelled
otherwise.

## Evidence-class summary

| Evidence class | Used? | Note |
|---|---|---|
| `source-verified` | yes | all stage traces and findings |
| `committed-artifact` | no | not used as proof |
| `runtime-probed` | no | not executed |
| `historical` | yes (one) | the prior "storageStructureId unstamped" caveat was re-checked and found resolved |

## Source symbol anchors

All 40 prompt-cited anchors resolve in current `src/farmbench/`.

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/farmbench/` |
|---|---|---|---|---|
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | yes | 23 |
| `src/farmbench/catalog/crops.ts#loadCropCatalog` | yes | yes | yes | 4 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 11 |
| `src/farmbench/engine/harvest.ts#harvestToInventory` | yes | yes | yes | 10 |
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | 5 |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | 18 |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes | 9 |
| `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | yes | yes | 9 |
| `src/farmbench/engine/varieties.ts#varietiesForCrop` | yes | yes | yes | 13 |
| `src/farmbench/engine/phenology.ts#stageForGdd` | yes | yes | yes | 15 |
| `src/farmbench/engine/phenology.ts#predictedFloweringDayFor` | yes | yes | yes | 4 |
| `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` | yes | yes | yes | 17 |
| `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor` | yes | yes | yes | 3 |
| `src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor` | yes | yes | yes | 10 |
| `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | yes | yes | yes | 8 |
| `src/farmbench/engine/yield.ts#nitrogenStressFactor` | yes | yes | yes | 7 |
| `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | yes | yes | yes | 4 |
| `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | yes | 9 |
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | yes | yes | yes | 10 |
| `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | yes | yes | yes | 5 |
| `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | yes | yes | yes | 8 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 |
| `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` | yes | yes | yes | 34 |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 |
| `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | yes | 11 |
| `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#cropCoefficient` | yes | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 94 |
| `src/farmbench/engine/weather.ts#weatherYearFor` | yes | yes | yes | **1** (declaration only) |
| `src/farmbench/engine/phenology.ts#stageForStandGdd` | yes | yes | yes | 2 |
| `src/farmbench/engine/phenology.ts#solarGddModifier` | yes | yes | yes | 2 |
| `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` | yes | yes | yes | 7 |
| `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes | yes | 5 |

Notes:

- `weatherYearFor` is exported but has no in-tree caller (declaration only).
  It is not on the `sunflower_flowers` path; recorded as informational, not a
  crop finding.
- `stageForStandGdd`, `solarGddModifier` and
  `VERNALIZATION_REQUIRED_CHILLING_HOURS` are current stage authorities.

## Source files cited by the prompt

All present under `src/farmbench/`: `catalog/crops.ts`, `catalog/schemas.ts`,
`catalog/seed-populations.ts`, `engine/agronomy.ts`, `engine/bees.ts`,
`engine/crop-completion.ts`, `engine/crop-nutrients.ts`, `engine/crop-quality.ts`,
`engine/elevator.ts`, `engine/harvest.ts`, `engine/infrastructure-assets.ts`,
`engine/ledger.ts`, `engine/market-sale-paths.ts`, `engine/observe-alerts.ts`,
`engine/observe-views.ts`, `engine/observe.ts`, `engine/phenology.ts`,
`engine/scheduler/index.ts`, `engine/scheduler/work-orders.ts`,
`engine/scoring.ts`, `engine/state/invariants.ts`,
`engine/storage-logistics.ts`, `engine/tick.ts`, `engine/timing-curves.ts`,
`engine/varieties.ts`, `engine/weather.ts`, `engine/yield.ts`,
`tools/registry/market-channels.ts`, `tools/registry/markets-tool-sell-spot.ts`,
`tools/registry/observability.ts`.

## Design docs read first

Read before tracing source (non-test files directly under `lat.md/`, plus root
`README.md` and `CHANGELOG.md`):

- `lat.md/flowers.md`, `crops.md`, `crop-operations.md`, `catalog.md`,
  `catalog-domains.md`, `land-water.md`, `weather.md`,
  `nutrient-herd-detail.md`, `scheduler.md`, `machinery-labor.md`,
  `marketing-channels.md`, `events-markets.md`, `finance.md`,
  `enterprise-economics.md`, `tool-catalog.md`, `tool-domains.md`,
  `tool-plumbing.md`.

## Re-checked "resolved" items (per prompt notes)

| Item | Current source result |
|---|---|
| `waterStressKyDiagnostics` reaches observation/view/tool | yes — `agronomy.ts`, `observe-alerts.ts`, `observe-views.ts`, `tools/registry/observability.ts` |
| Caller-controlled sale pricing fixed | yes — `settledLotPriceCents` + ignored price/grade args on `sell_direct`/`settle_florist_demand` |
| `MULCH_BONUS_CROPS` in `timing-curves.ts`, consumed at harvest | yes |
| `FLOWER_COOLER_CAPITAL_CENTS` exported | yes — 400,000 |
| `stageForStandGdd` is the flowering-stage authority | yes |
| `sunflower_flowers` distinct id + Sclerotinia group + boosted pollination | yes |
| `storageStructureId` unstamped | **stale** — `holdFlowers` stamps the cooler structure id, setpoints and stored date |
| `ROTATION_INTERVAL_YEARS` has no `sunflower_flowers` row | still true (F-09) |
| rain/wind bloom damage unpriced | still true (F-01) |
| pollination moves bunch count only | still true (F-02) |
| `predictedFloweringDay` not recomputed after cut | still true (F-03) |
| florist demand 120–480 bunches far below production | still true (F-07) |

## Command / runtime notes

- `bun test`, the full check chain and a live model provider were not run.
- No fixed-seed dispatcher probe was executed; runtime behaviour is marked
  "not re-probed".
- `git status` could not be read (dubious ownership), but no source, test,
  catalog, config or `lat.md/` file was modified.

---

## Implementation-pass verification (2027-01-01)

Every command below was run in `/workspace/farmer-bench` against the current
(shared, parallel-worker) working tree.

| Command | Result |
|---|---|
| `bun test tests/flower-demand.test.ts` | **5 pass / 0 fail** (after updating the demand-band assertions to the acreage-scaled cap) |
| `bun test tests/unit/engine/cut-flowers-entity-readiness.test.ts` | **13 pass / 0 fail** (CF-02 cooler capacity, CF-03 rain damage, CF-08 bloom reset, CF-09 `gddToNextCut`, CF-06/07/13 catalog+deadline+rotation) |
| `bun test tests/unit/engine/sunflower-flowers-entity-readiness.test.ts` | **5 pass / 0 fail** (SF-01 pollination grade, SF-02 `flowerOutlook`, SF-03 acreage-scaled demand, SF-04 catalog name, SF-05 final planting day) |
| `bun test tests/unit/engine/sunflower-flowers-crop-guide.test.ts` | **blocked** — the `tools/registry.ts` entry throws `ReferenceError: Cannot access 'observeToolEntries' before initialization`. Root cause is an import cycle added in the shared tree this session: `tools/registry/observe.ts` (new line `import { buildCoverageContract } from '../../validity/coverage-contract.ts'`) → `validity/coverage-contract.ts` → `validity/exploits.ts` → `tools/registry.ts`. Not introduced by this pass and not fixed here (another worker's module); the same import path also breaks `tests/unit/v6-flower-farmer.test.ts` |
| `bunx biome format --write <9 touched files>` | **pass** — 9 files formatted, 5 fixed |
| `bunx biome check <6 touched src files>` | **no format errors left**; remaining items are pre-existing `noUnusedImports` / `noShadow` warnings in code this pass did not touch |
| `bun run types` (`tsc --noEmit`) | **environment-limited** — killed by the 400 s timeout on this shared container; not a failure result |
| `bun run scripts/check-import-cycles.ts` | ran; reports the pre-existing 3-module (`phenology`/`timing-curves`/`varieties`) and 143-module engine cycles, none authored by this pass |

Runtime behaviour of the crop loop itself was not re-probed with a fixed-seed
dispatcher run (not authorised for this pass); the regression tests above
exercise each fixed path end to end inside the engine and tool handlers.
