# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe was run (no operator authorisation); evidence class for
all checks below is `source-verified`. Prior report contents were replaced; the
`prior/` and `probes/` folders were not present and were not touched.

## Source symbol anchors

Occurrences are identifier counts in `src/farmbench` excluding JSON data.

| Anchor | File present | Symbol present | Occurrences | Caller status |
|---|---|---|---|---|
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | 64 | live |
| `src/farmbench/catalog/crops.ts#loadCropCatalog` | yes | yes | — | live |
| `src/farmbench/engine/state/land-state.ts#LandParcelState` | yes | yes | — | live |
| `src/farmbench/engine/state/field-state.ts#FieldState` | yes | yes | — | live |
| `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MIN` | yes | yes | 9 | live |
| `src/farmbench/engine/field-zones.ts#FIELD_ZONES_MAX` | yes | yes | — | live |
| `src/farmbench/engine/field-zones.ts#assertFieldZones` | yes | yes | — | live |
| `src/farmbench/engine/field-zones.ts#createFieldZones` | yes | yes | 5 | live |
| `src/farmbench/engine/field-zones.ts#fieldZonesYieldFactor` | yes | yes | 2 | read-only (`describeFieldZones`) |
| `src/farmbench/engine/field-zones.ts#rollupZoneScalars` | yes | yes | 2 | live |
| `src/farmbench/engine/field-zones.ts#describeFieldZones` | yes | yes | 4 | live |
| `src/farmbench/engine/field-zones.ts#appendZonedHistory` | yes | yes | 1 | **zero callers (FFZ-08)** |
| `src/farmbench/engine/field-zones.ts#mergeZonedHistoryToField` | yes | yes | 1 | **zero callers (FFZ-08)** |
| `src/farmbench/engine/crop-zones.ts#buildStripField` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zones.ts#plantZone` | yes | yes | 10 | live |
| `src/farmbench/engine/crop-zones.ts#validateZonePlant` | yes | yes | 5 | live |
| `src/farmbench/engine/crop-zones.ts#advanceZoneTick` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zones.ts#advanceAllZones` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zones.ts#isZoneMature` | yes | yes | 2 | live |
| `src/farmbench/engine/crop-zones.ts#remainingSeasonGdd` | yes | yes | 28 | live |
| `src/farmbench/engine/crop-zones.ts#ZONE_GDD_TARGETS` | yes | yes | 5 | live |
| `src/farmbench/engine/crop-zones.ts#ZONE_GDD_BASE_C` | yes | yes | 2 | live |
| `src/farmbench/engine/crop-zones.ts#harvestZone` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zones.ts#ZoneCommodityLot` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zones.ts#ZONE_CATALOG_MAX_YIELD_BU_AC` | yes | yes | 1 | **declaration only** |
| `src/farmbench/engine/crop-zones.ts#ZONE_SAFE_MOISTURE_PCT` | yes | yes | 5 | live (non-flower branch) |
| `src/farmbench/engine/crop-zones.ts#appendZoneHistory` | yes | yes | 2 | live |
| `src/farmbench/engine/crop-zones.ts#rotationPenaltyForZone` | yes | yes | 1 | **zero callers (FFZ-08)** |
| `src/farmbench/engine/crop-zones.ts#fieldRollupCropId` | yes | yes | 4 | live |
| `src/farmbench/engine/crop-zones.ts#isHeterogeneousField` | yes | yes | 9 | live |
| `src/farmbench/engine/crop-zones.ts#withStandTelemetry` | yes | yes | 3 | live (field stand) |
| `src/farmbench/engine/crop-zones.ts#microclimateForField` | yes | yes | 1 | **zero callers (FFZ-08)** |
| `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` | yes | yes | 8 | live |
| `src/farmbench/engine/crop-zones.ts#HAIL_EVENT_INTENSITY` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zones.ts#dynamicWaterFilledPoreSpace` | yes | yes | 7 | live |
| `src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop` | yes | yes | 5 | live |
| `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` | yes | yes | 1 | **zero callers (FFZ-08)** |
| `src/farmbench/engine/zone-fanout.ts#parseZoneScope` | yes | yes | 8 | live |
| `src/farmbench/engine/zone-fanout.ts#planPlantFanout` | yes | yes | 3 | live |
| `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` | yes | yes | 3 | live |
| `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` | yes | yes | 4 | live |
| `src/farmbench/engine/crop-zone-commit.ts#isZoneDEOp` | yes | yes | 4 | live |
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | yes | yes | 15 | live |
| `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | yes | yes | 5 | live |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 23 | live |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | 8 | live |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | 516 | live |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | 44 | live |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | 28 | live |
| `src/farmbench/engine/phenology.ts#solarGddModifier` | yes | yes | 2 | live (internal) |
| `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` | yes | yes | 13 | live (incl. zoned cut) |

## Cited source files (all present)

`src/farmbench/catalog/schemas.ts`, `catalog/crops.ts`,
`engine/field-zones.ts`, `engine/crop-zones.ts`, `engine/zone-fanout.ts`,
`engine/crop-zone-commit.ts`, `engine/flower-contract.ts`,
`engine/flower-quality.ts`, `engine/flower-enterprise.ts`,
`engine/infrastructure-assets.ts`, `engine/observe.ts`,
`engine/zone-observability.ts`, `engine/phenology.ts`, `engine/agronomy.ts`,
`engine/weather.ts`, `engine/scheduler/work-orders.ts`,
`engine/scheduler/index.ts`, `engine/scheduler/machine-capability.ts`,
`engine/state/field-state.ts`, `engine/state/land-state.ts`,
`engine/state/invariants.ts`, `engine/state/invariants-advanced-systems.ts`,
`engine/tick.ts`, `engine/ledger.ts`, `engine/scoring.ts`,
`engine/realism/zone-nav.ts`, `engine/workforce.ts`,
`engine/task-assignments.ts`, `tools/registry/field-work.ts`,
`tools/registry/observability.ts`, `tools/registry/advanced-systems.ts`,
`tools/registry/market-channels.ts`, `tools/registry/storage.ts`,
`tools/registry-work-order-harvest.ts`, `tools/registry-work-order-planting.ts`,
`catalog/data/crops/cut_flowers.json`, `catalog/data/crops/sunflower_flowers.json`.

## lat.md docs read (non-test, non-cache)

`lat.md/flowers.md`, `land-water.md`, `spatial-realism.md`,
`precision-agronomy.md`, `spatial-internals.md`, `crops.md`,
`crop-operations.md`, `weather.md`, `scheduler.md`, `machinery-labor.md`,
`state-model.md`, `invariants.md`, `scoring.md`, `tool-catalog.md`,
`tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus root `README.md` and
`CHANGELOG.md`.

## Summary

- Anchors verified: 54; missing: 0.
- Zero-caller anchors: 5 (`microclimateForField`, `zoneStandPlanterParity`,
  `rotationPenaltyForZone`, `appendZonedHistory`, `mergeZonedHistoryToField`).
- Declaration-only constant: `ZONE_CATALOG_MAX_YIELD_BU_AC`.
- lat.md references unresolved: 0.
- Runtime probe: none (not authorised). Economic result: not re-probed.

## Implementation verification (2027-01-01)

Re-verification after closing the findings in the current tree (HEAD
`c655e1504` plus this pass). Evidence class: `runtime-probed` (targeted unit
tests) and `source-verified`.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/land-flower-field-zones.test.ts` | **9 pass / 0 fail** — per-zone weather offsets bounded + distinct GDD, per-zone fanout `FIELD_NOT_TRAFFICABLE` block, agronomy tick persists frozen-vs-warm zone `trafficable`, zone water pools advance, zone flower readout fields, cross-zone parity invariant (fail/pass with skip), dead helpers absent |
| `bun test tests/unit/engine/field-zones.test.ts` | **7 pass / 0 fail** — history test now asserts the live `appendZoneHistory` authority |
| `bun test tests/unit/engine/crop-zones.test.ts` | **14 pass / 0 fail** |
| `bun test tests/unit/engine/work-orders-zones.test.ts tests/unit/engine/zone-observability-contract.test.ts` | **36 pass / 0 fail** |
| `bun test tests/unit/engine/field-zones-readiness.test.ts` | **6 pass / 0 fail** — includes F-04 `advanceZoneSoilWater` |
| `bun test tests/unit/engine/zoned-harvest-parity.test.ts tests/unit/engine/work-orders-zones.test.ts` | 36 pass / **2 fail (pre-existing, unrelated)** — sclerotinia factor and bloom-insecticide pricing; failure paths are in `crop-zone-commit`/`bees` behaviour not touched here |
| `bun test tests/unit/engine/enh-zoned-harvest-settlement.test.ts` | 11 pass / **1 fail (pre-existing, unrelated)** — wet-zone `storageQuality.storability` null assertion |
| `bun test tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` | **blocked by shared-tree TDZ** `ReferenceError: Cannot access 'observeToolEntries' before initialization` in `src/farmbench/tools/registry.ts:136` (re-run twice, persists; file not touched by this pass) |
| `bun -e "import { requiredSpecialtyForOperation } from './src/farmbench/engine/workforce.ts'; ..."` | `flower_cutter` for `cut_flowers` and `sunflower_flowers`; `machine_operator` for `corn` (direct verification of FFZ-07) |
| `bunx biome format --write <touched files>` + `bunx biome check <touched files>` | formatting clean; remaining diagnostics are pre-existing shared-file lint items |
| `bun run types` (`tsc --noEmit`) | **environment-limited**: killed by timeout after 600 s (whole-repo tsc does not finish on this machine) |
| `lat check` | 329 pre-existing repo-wide paragraph-length errors; none reference the edited sections or new symbols |

### Per-finding implementation evidence

- **FFZ-03**: `weather.ts#zoneWeatherOffsetForZone` / `zoneWeatherForZone`
  (bounded limits `ZONE_WEATHER_TEMP_OFFSET_LIMIT_C = 0.6`,
  `ZONE_WEATHER_FROST_OFFSET_LIMIT_C = 0.5`,
  `ZONE_WEATHER_PRECIP_FACTOR_LIMIT = 0.15`); `crop-zones.ts#advanceAllZones`
  takes a `weatherForZone` detour; `agronomy.ts` zone loop resolves per-zone
  weather, frost floor, WFPS (from `zoneSoils`) and `trafficable`;
  `zone-fanout.ts#planHarvestFanout` takes a per-zone trafficability predicate;
  `registry-work-order-harvest.ts#createZonedHarvestWorkOrder` gates per zone;
  `ZoneState.trafficable` is validated by `invariants-advanced-systems.ts` and
  published in `observe.ts` and `observability.ts` zone rows.
- **FFZ-04**: `zone-observability.ts#zoneFlowerCutReadout` is consumed by
  `observe.ts#buildObservation` (`flowerCutting`), `get_field_status` and
  `get_zone_detail`.
- **FFZ-05**: `invariants-advanced-systems.ts` cross-zone parity check over
  `flowerCutSkip`; `recordZoneHarvestSkip` writes the skip; contract documented
  in `lat.md/flowers.md` "Repeat-cut lifecycle".
- **FFZ-06**: `zoneHarvestCommitBlock` + `recordZoneHarvestSkip` in
  `scheduler/index.ts` pre-commit path; harvest branch emits `ZONE_NOT_MATURE`
  notice and leaves the order retryable.
- **FFZ-07**: `workforce.ts#requiredSpecialtyForOperation` used by
  `scheduler/index.ts` operator qualification.
- **FFZ-08**: `microclimateForField`, `appendZonedHistory`,
  `mergeZonedHistoryToField` deleted; `zoneStandPlanterParity` and
  `rotationPenaltyForZone` have live callers.
- **FFZ-09**: `labor.ts#flowerCutPostingKey` includes the `field:zone` scope;
  `flowerEnterpriseBudget.cutCount` counts distinct scoped posting keys.
- **FFZ-10**: `agronomy-field-weather.ts#advanceZoneSoilWater` settles zone
  water/temperature daily and is applied by `agronomy.ts`.
