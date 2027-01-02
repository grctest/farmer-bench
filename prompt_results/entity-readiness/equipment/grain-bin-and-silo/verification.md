# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. **No runtime probe was executed.** Every row below is `source-verified`
unless marked otherwise.

## Prompt source anchors

| Anchor | File | Symbol | Exported | Production callers | Evidence |
|---|---|---|---|---|---|
| `catalog/grain-handling.ts#loadGrainHandlingCatalog` | yes | yes | yes | `catalog/loader.ts` bundle fan-out | source-verified |
| `engine/scenario.ts#STRUCTURES` | yes | yes | no (module-private) | `buildStartingState` only | source-verified |
| `engine/state/storage-state.ts#StructureState` | yes | yes | yes | 45+ references | source-verified |
| `engine/storage-logistics.ts#binPrepSpoilageMultiplier` | yes | yes | yes | `market-system.ts:644` | source-verified |
| `engine/storage-logistics.ts#BIN_PREP_FRESH_DAYS` | yes | yes | yes | `binPrepStampMatchesYear`, `binPrepFreshDaysRemaining` | source-verified |
| `engine/storage-logistics.ts#advanceWetHoldingClocks` | yes | yes | yes | `market-system.ts:548` | source-verified |
| `engine/storage-logistics.ts#binMixingSpoilageShare` | yes | yes | yes | `drying.ts:729` (`grainNightShrinkLossBase`) | source-verified |
| `engine/storage-logistics.ts#siloHeatingRisk` | yes | yes | yes | `market-system.ts:680`, `drying.ts`, `public/engine` | source-verified |
| `engine/storage-logistics.ts#grainQualityDecayBu` | yes | yes | yes | `drying.ts:776`, `binSpoilageLossBu` | source-verified |
| `engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | yes | `tools/registry/storage.ts`, `crop-completion-harvest.ts`, `forage.ts` | source-verified |
| `engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | yes | yes | `market-system.ts:652`, `crop-quality.ts:1401`, `storage.ts:2686`, `observe-views-slices.ts:375` | source-verified |
| `engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes | yes | `events.ts:1189` | source-verified |
| `engine/infrastructure-assets.ts#protectAssetsFromFlood` | yes | yes | yes | `tools/registry/infrastructure.ts:1017` | source-verified |
| `engine/drying.ts#safeStorageMoisture` | yes | yes | yes | `storage.ts:1370`, `storage.ts:2469`, `drying.ts:509` | source-verified |
| `engine/drying.ts#aerationEquilibriumMoisturePct` | yes | yes | yes | `observability.ts:272`, `observe-views.ts:4662`, `drying.ts:2478` | source-verified |
| `engine/drying.ts#mycotoxinRiskIndex` | yes | yes | yes | `effectiveGradeForLot`, `bin-entry.ts:165`, sale gates | source-verified |
| `engine/drying.ts#binEntryAllowed` | yes | yes | yes | `bin-entry.ts:211`, `infrastructure-assets.ts:2353`, `observe` read | source-verified |
| `engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | `agronomy.ts:2401` (root/forage/flower only) | source-verified |
| `engine/crop-quality.ts#grainGradeAfterStorageDays` | yes | yes | yes | `market-system.ts:268` | source-verified |
| `tools/registry/storage.ts#storageToolEntries` | yes | yes | yes | `tools/registry.ts:177` | source-verified |
| `tools/registry/machinery-repair.ts#repairStructureToolEntries` | yes | yes | yes | **none** (filter of `repairToolEntries`) | source-verified |
| `engine/machinery.ts#resaleValueAtCondition` | yes | yes | yes | `tools/registry/machinery.ts`, `structureResaleValueAtCondition` | source-verified |
| `engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | yes | `tools/registry/machinery-auction.ts:70` (machines only) | source-verified |
| `engine/observe.ts#buildObservation` | yes | yes | yes | dispatcher/observation | source-verified |
| `engine/tick.ts#runTick` | yes | yes | yes | runner | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 500+ callers | source-verified |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | runner/benchmark | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | `tick.ts`, `runner/dispatcher.ts:1660` | source-verified |
| `engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | yes | `machinery-system.ts` | source-verified |
| `engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | `machinery.ts` | source-verified |
| `tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | no | registered in `machinery` entry set | source-verified |
| `engine/drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | yes | yes | `effectiveDryingAirTempC`, observation | source-verified |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | `registry.ts` schema generation | source-verified |
| `engine/machinery-system.ts#applyMachineOdometer` | yes | yes | no (module-private) | `createMachinerySystem` | source-verified |

## Additional symbols audited for this entity

| Symbol | File:line | Status |
|---|---|---|
| `F-01` `silo` as a `StructureState` | `engine/scenario.ts:113-162`, callers of `state.structures` | **absent** — only `OPENING_INFRASTRUCTURE` |
| `failedStorageSpoilageFactor` no-arg branch | `infrastructure-assets.ts:1418-1425` | zero production callers |
| `WORK_ORDER_OPERATIONS` fill/draw | `scheduler/work-orders.ts:101-102` | declared, no creator/settler |
| `STORAGE_WORK_ORDER_OPERATIONS` | `tools/registry/storage.ts:132-135` | declared, `queued:false` only |
| `PROVISIONAL_GRAIN_TEMPERATURE_C` | `market-system.ts:1022` | fixed 25 °C fallback used at `:680` |
| `siloHeatingRiskLots` | `storage-logistics.ts:1232` | no production caller |
| `SILO_HEATING_EVENT_PROPOSAL` | `storage-logistics.ts:1264` | declared, not wired |
| `structureSaleGrossCents` | `tools/registry/structures.ts:200` | live (`sell_structure`) |
| `auctionSettlement` | `engine/machinery.ts:2218` | live (`sell_structure`) |
| `structureResaleValueAtCondition` | `engine/machinery.ts:514` | live (`sell_structure`) |
| `assertStorageAssignments` | `engine/state/invariants.ts:919` | live via `assertStateInvariants` |
| `assertStructures` | `engine/state/invariants.ts:885` | live via `assertStateInvariants` |
| `ageStoredGrainGradesNight` | `market-system.ts:235` | live at `:771` |
| `binPrepFreshDaysRemaining` | `storage-logistics.ts:876` | live in `storageView` |
| `authorizeStorageEntry` | `infrastructure-assets.ts:2335` | live from `enterBin` |

## `lat.md` references relied on

| Reference | Resolved |
|---|---|
| `lat.md/crop-operations.md#Hauling and storage` | yes |
| `lat.md/crops.md#Crop quality and rotation memory` | yes (`crops.md:104`) |
| `lat.md/land-water.md#Farm utilities` | yes |
| `lat.md/catalog.md` | yes |
| `lat.md/catalog-loaders.md` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/scheduler.md#Standing night automations` | yes |
| `lat.md/machinery-labor.md#Machinery wear` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md#Structure sale and build tools` | yes |
| `lat.md/tools.md` | yes |
| `README.md`, `CHANGELOG.md` | yes |

## Arithmetic / exclusivity checks (source-derived)

| Claim | Result |
|---|---|
| 1,000 bu / condition 70 / 800,000¢ in `STRUCTURES` | confirmed (`scenario.ts:128-139`) |
| `grain_bin` due day 160, `silo` due day 210 | confirmed (`infrastructure-service.ts:47-60`) |
| due day 210 inside the 365-day horizon | confirmed (210 ≤ 365) |
| 180-day prep freshness | `BIN_PREP_FRESH_DAYS = 180` (`storage-logistics.ts:501`) |
| 0.6 / 0.45 / 1.0 pref/baited/unprepped | confirmed (`:503-507`) |
| .25 failed-structure step, capped at 2.0 | confirmed (`infrastructure-assets.ts:1372`, `:1424`) |
| 2-pt mixing limit, share capped at 0.25 | confirmed (`storage-logistics.ts:1316`, `:1386`) |
| silo heating gate: >20% / >20 °C / >24 h | confirmed (`:1181-1188`) |
| mycotoxin sample threshold 50 | confirmed (`drying.ts:1325`) |
| entry gate: O2 <19.5% refused | confirmed (`drying.ts:1946-1958`) |
| full-condition basis of the 70-condition bin | 800,000 × 100 / 70 = 1,142,857¢; at condition 70 → 800,000¢ |
| `sell_structure` net at condition 70 | 800,000 − 3% (24,000) − 15,000 = **761,000¢** |

## Summary

- Prompt anchors checked: 34; missing: 0.
- Anchors present but not exported: 3 (`STRUCTURES`, `lay_up_machine`,
  `applyMachineOdometer`).
- Anchors with zero production callers: 1 (`repairStructureToolEntries`).
- Runtime probes executed: 0.

## Implementation verification (2027-01-02)

Commands run after the remediation (all from `/workspace/farmer-bench`):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-grain-bin-and-silo.test.ts` | **36 pass, 0 fail** (adds F-01/F-02/F-04/F-06 and F-03/F-05 regression cases; 4 stale fixture assertions fixed) |
| `bun test tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts` | 49 pass, 0 fail |
| `bun test tests/unit/engine/weather-damage-to-panels-farmer.test.ts tests/unit/engine/wind-turbine-entity-readiness.test.ts` | 16 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-bin-silo-steward.test.ts` | 11 pass, 0 fail |
| `bun test tests/storage-bin-prep.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/w3-storage.test.ts` | 20 pass, 0 fail |
| `bunx biome check <touched files>` | format fixed on the test file; remaining 1 error is a pre-existing `noUnusedVariables` (`infrastructure-assets.ts:3728`, parallel change) and 13 pre-existing `noShadow` warnings |
| `bunx lat check` | 334 pre-existing repo-wide errors; **no error references the lines added** (`BIN_MOISTURE_SPREAD_LIMIT_PCT`, `binMixingDecision`, `auctionRealisedGrossCents`, `buildGrainBinStructure` not present in the error log) |
| `bun test tests/golden/noop-run.test.ts` | 1 fail — `NOOP_GOLDEN_CATALOG_HASH` stale before this pass (parallel catalog changes); opening-state golden hash also stale now that the opening state includes `silo`; not regenerated |
| probe: `buildStartingState` + `store_grain` into `silo` | `OK`, occupancy 1,000/2,000, invariants pass |
| probe: failed `silo` asset → `failedStorageSpoilageFactor(state, 'silo')` | `1.25`; `store_grain` → `STRUCTURE_FAILED` with `enablingTool: repair_infrastructure_asset` |
| probe: `build_structure {structureKind: 'silo'}` | `OK`, `silo_2` structure + `silo-2` asset (kind `silo`) |
| probe: `repair_structure` on condition-50 opening `grain_bin_hopper` | `OK` (cost 228,571 c, condition 70); at condition 100 → `STRUCTURE_AT_FULL_CONDITION` with the identical state |
| probe: `start_work_order {operation: 'store_grain'}` | `VALIDATION_ERROR` with `enablingTool: manage_storage` |
| probe: `buildObservation(base()).sales.assetSales.structures['grain_bin_hopper']` | gross 800,000 / commission 24,000 / transport 15,000 / `estimatedProceedsCents` 761,000 |

### Runtime probes executed

- Source-derived error cases above are `runtime-probed` via `bun -e` one-off
  scripts against the current tree; no fixed-seed 365-day dispatcher run was
  performed, so economic viability remains **not re-probed**.

### Stale artifacts (not regenerated)

- `tests/golden/canary-hashes.ts#NOOP_GOLDEN_INITIAL_STATE_HASH` and
  `#NOOP_GOLDEN_CANARY_HASHES` (opening state gained the `silo` structure and
  its 1,600,000 c book value).
- `NOOP_GOLDEN_CATALOG_HASH` was already stale before this pass. Golden
  regeneration (`bun run golden:update`, `bun run reference:year`,
  `bun run api:manifest`) was explicitly out of scope.

- `bun test tests/unit/engine/scenario.test.ts` — its `structures` length assertion
  was updated 6 → 7 for the opening `silo`; the test file's frozen opening NAV /
  owner-equity numbers were already stale from parallel remediation (unrelated
  numbers) and were left for the owning worker.
- `bun test tests/unit/entity-readiness/land-home-place-40.test.ts` — 11 pass.
