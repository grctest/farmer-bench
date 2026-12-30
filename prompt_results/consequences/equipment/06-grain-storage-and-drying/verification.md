# Verification

Static re-verification on 2026-12-28 against the current `src/`, `catalog/` and `lat.md/` tree. **No runtime probe was authorized or executed.** No test, lint, typecheck, `lat check`, full check or live provider was run.

## Evidence-read confirmation

- Read all non-test Markdown files directly under `lat.md/` (59 files; excluded `lat.md/tests/**` and `lat.md/.cache/**`).
- Read root `README.md` and `CHANGELOG.md`.
- Used `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the implementation map.
- Read current source/catalogs first; previous `prompt_results/` files were stubs and were treated as historical only.
- Did not use `plans/`, `deferred/` or old prompt text as current truth.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeat seed analysis for `2`, `3` (not executed) |
| Ruleset | `standard` (`configId: 'standard'`; `resolveRunConfig` uses `realism_v1` for zoned runs) |
| Opening scenario | Standard opening, seed 1, hopper bin + `grain_bin` + `silo` |
| Observability / livestock detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730-day carryover analysis |
| Runtime probe | **none** |

## Source-symbol and call-graph checks

| Anchor | File | Symbol | Live caller status | Evidence |
|---|---|---|---|---|
| `STRUCTURES`, `OPENING_INFRASTRUCTURE`, `buildStartingState` | `src/farmbench/engine/scenario.ts` | present | module-local consumed by `buildStartingState` | `source-verified` |
| `EQUIPMENT_OPERATIONS`, `parseEquipmentCatalog` | `src/farmbench/catalog/equipment.ts` | present | catalog loader | `source-verified` |
| `StructureState`, `InventoryLotState` | `src/farmbench/engine/state/storage-state.ts` | present | state core | `source-verified` |
| `parseGrainHandlingCatalog` | `src/farmbench/catalog/grain-handling.ts` | present | catalog loader | `source-verified` |
| `advanceWetHoldingClocks` | `src/farmbench/engine/storage-logistics.ts` | present | `market-system.ts` every phase | `source-verified` |
| `grainQualityDecayBu`, `binPrepSpoilageMultiplier`, `binPrepStampMatchesYear` | `storage-logistics.ts` | present | Night storage block / `prepBin` | `source-verified` |
| `siloHeatingRisk`, `siloHeatingRiskLots`, `siloHeatingLossBu` | `storage-logistics.ts` | present | `market-system.ts` Night; `infrastructure-assets.ts` | `source-verified` |
| `binMixingDecision`, `binMixingSpoilageShare`, `binMixingSpoilageLoss` | `storage-logistics.ts` | present | `store_grain`, `move`, Night shrink | `source-verified` |
| `binMixingDockageCents` | `elevator.ts` | present | **no caller outside file** (F-05) | `source-verified` |
| `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `MAX_DRYER_BUSHELS_PER_CALL` | `drying.ts` | present | `dry_batch`, automation | `source-verified` |
| `planDryerBatch`, `estimateDrying`, `dryGrainLot` | `drying.ts` | present | `dry_batch`, automation | `source-verified` |
| `effectiveGradeForLot`, `settledLotPriceCents` | `drying.ts` / `market-sale-paths.ts` | present | all main sale paths | `source-verified` |
| `mycotoxinRiskIndex`, `grainStorageRiskReadout`, `preSaleStorageRiskView` | `drying.ts` | present | `get_storage_status`, observation | `source-verified` |
| `binEntryAllowed` | `drying.ts` | present | `bin-entry.ts`, `infrastructure-assets.ts` | `source-verified` |
| `coStoredContagionUplift`, `coStoredMycotoxinRisk`, `applyCoStoredRiskIndexesNight` | `drying.ts` | present | Night + effective grade | `source-verified` |
| `failedStorageSpoilageFactor`, `FAILED_BIN_SPOILAGE_STEP` | `infrastructure-assets.ts` | present | Night + `store_grain` | `source-verified` |
| `applyStructureWeatherDamage`, `applyFloodAssetExposure` | `infrastructure-assets.ts` | present | `events.ts` Night/event | `source-verified` |
| `protectAssetsFromFlood` | `infrastructure-assets.ts` | present | `protect_flood_assets` tool | `source-verified` |
| `inspectInfrastructureAsset`, `repairInfrastructureAsset` | `infrastructure-assets.ts` | present | tools | `source-verified` |
| `advanceInfrastructureNight` | `infrastructure-assets.ts` | present | `automation.ts#runNightAutomations` | `source-verified` |
| `dryerServiceAdjustedBatch`, `serviceDryer` | `infrastructure-assets.ts` | present | **no caller** (F-01) | `source-verified` |
| `applyStorageExplosion`, `applyStorageCombustionNight`, `cleanStorageStructure` | `infrastructure-assets.ts` | present | Night tail / `clean_bin` | `source-verified` |
| `authorizeStorageEntry` | `infrastructure-assets.ts` | present | `enter_bin`, root store | `source-verified` |
| `assertLotSaleable`, `binMixingDockageCents`, `settlementGradeAfterStorage` | `elevator.ts` | present | `settle_elevator`, `sell_direct`, `sell_spot`, Night | `source-verified` |
| `resaleValueAtCondition` | `machinery.ts` | present | `sell_structure`, NAV | `source-verified` |
| `auctionRealisedGrossCents` | `machinery.ts` | present | machinery auction paths | `source-verified` |
| `storageToolEntries`, `STORAGE_WORK_ORDER_OPERATIONS` | `tools/registry/storage.ts` | present | registry assembly | `source-verified` |
| `infrastructureToolEntries` | `tools/registry/infrastructure.ts` | present | registry assembly | `source-verified` |
| `repairToolEntries` / `repairStructureToolEntries` | `tools/registry/machinery-repair.ts` | present | `repair_structure` registered via `repairToolEntries` | `source-verified` |
| `buildObservation`, `runTick`, `postLedgerEntry`, `computeNav`, `assertStateInvariants` | respective engine files | present | central hubs | `source-verified` |

## Public tool / registry reachability checks

| Tool | Registry entry | Phase | State gate | Engine handler |
|---|---|---|---|---|
| `manage_storage` | `storage.ts#storageToolEntries` order 25 | M/A/E | storage domain / active structures | `prepBin`, `enterBin`, `dryBatch`, `aerateStorage`, `moveStorageLot`, `cleanBin`, `baitStoragePests`, `setDryingTemp`, `refuelDryer` |
| `store_grain` | `storage.ts#storageToolEntries` order 26 | M/A/E | structures present | inline handler in `storage.ts` |
| `get_storage_status` | `observability.ts` order 1.4 | `*` | always | `preSaleStorageRiskView` |
| `get_bin_safety_status` | `infrastructure.ts` order 59.96 | `*` | always | `binSafetyStatus` / `binEntryAllowed` |
| `inspect_infrastructure_asset` | `infrastructure.ts` order 59.92 | M/A/E | always | `inspectInfrastructureAsset` |
| `repair_infrastructure_asset` | `infrastructure.ts` order 59.93 | M/A/E | always | `repairInfrastructureAsset` |
| `build_structure` / `sell_structure` | `structures.ts` (46.7 / 46.6) | M/A/E | structures/equipment | `buildGrainBinStructure` / inline sale |
| `repair_structure` | `machinery-repair.ts#repairToolEntries` | M/A/E | construct work order | inline handler |
| `protect_flood_assets` | `infrastructure.ts` order 59.94+ | M/A/E | active/paid flood | `protectAssetsFromFlood` |
| `get_infrastructure_status` / `get_structure_status` | `infrastructure.ts` | `*` | always | read-only projections |

## Wiring assertions (source-derived)

1. `runTick` canonical systems include `markets`, `scheduler`, `events`, then `observation`; `markets` Night calls `advanceWetHoldingClocks`, lot shrink, heating, `ageStoredGrainGradesNight`, `applyCoStoredRiskIndexesNight` and the `heating`/`storage` realized-loss postings.
2. `scheduler` Night runs `runNightAutomations` → `advanceInfrastructureNight` → inspection/failure roll → `applyStorageNightTail` (dust, explosion, combustion, pests).
3. `events` calls `applyStructureWeatherDamage` for `STRUCTURE_DAMAGE_EVENT_IDS` (including `fire`) and `applyFloodAssetExposure` on an overdue flood.
4. `dry_batch` refuses `DRYER_BROKEN`, `NO_DRYER_FUEL`, `INSUFFICIENT_FUNDS`, `UNSAFE_STORAGE`, `ALREADY_DRY` before any state write, and uses `postOnceKeyedLedgerEntry` for fee and fuel.
5. `store_grain` refuses `STRUCTURE_FAILED`, `UNSAFE_STORAGE`, `BIN_MOISTURE_SPREAD`, `BIN_HANDLING_CLASS_MISMATCH`, `NON_GRAIN_STORAGE_PROFILE`, and written attempts leave state unchanged.
6. `enter_bin` calls `authorizeStorageEntry` when the lot is in a structure; `performBinEntry` then records a row and may apply one dust loss.
7. `sell_direct`, `sell_spot`, `settle_elevator`, and Night fills each pass through `settledLotPriceCents` and `effectiveGradeForLot` (except the pest gap documented in F-02).
8. `computeNav` uses `structureNavBasisCents` for structures, excludes linked infrastructure assets from the duplicate sub-bucket, adds `infrastructureAssetNavValueCents`, and applies `refusedLotNavHaircutCents`.

## Replay / year-boundary assertions

- `clock.ts#advancePhase` at day 365 returns `{ yearIndex: yearIndex + 1, day: 1, phase: 'morning', ticks }`; no state object is reconstructed.
- `advanceWetHoldingClocks` adds 9 h in the night phase and 24 h/day total; a 365-day wet lot accumulates a monotonic clock and is never silently cleared.
- `binPrepStampMatchesYear` compares same year and absolute elapsed ≤180 d; at year rollover the multiplier returns to 1.0 but `lastBinPrepYearIndex/Day` persists.
- `ageStoredGrainGradesNight` uses `currentOrdinal = yearIndex * 365 + day` and skips a lot already aged on that ordinal; no double-age on replay.
- `applyStorageExplosion` uses a deterministic seed coordinate; `postLedgerEntry` and `applyStructureConditionWrite` produce the same state on replay from the same snapshot. No per-day explosion once-key exists (F-08).
- `assertStateInvariants` verifies ledger cash equals `finance.cashCents`, entity references and state bounds on every tick. No runtime failures were observed (not run).

## Explicit non-re-probed statements

- **No fixed-seed public-dispatcher probe** was run. The prompt allows a minimal probe only if explicitly authorized; no authorization was supplied in this run.
- **No tests, lint, typecheck, `lat check`, full checks, or providers** were run.
- **Seeds 2 and 3** were not executed as repeats; their paths are analytically identical because the relevant draws are seed-keyed coordinates, but this is not runtime-proven.
- **730-day carryover** and **`realism_v1` zoned source fields** were not executed; all year-boundary claims are source-derived from `advancePhase` and persisted field arithmetic.
- **Opening NAV** is source-derived (storage carrying components 1,132,500¢), not a runtime `computeNav` readout.
- **No committed probe logs/hashes** exist under this report's `probes/` (directory absent).

## Summary counters

| Check | Result |
|---|---|
| Non-test `lat.md` files read | 59 |
| Source files inspected for this scope | ≥ 25 |
| Confirmed zero-caller prompt symbols | `serviceDryer`, `dryerServiceAdjustedBatch`, `binMixingDockageCents` |
| Runtime probes executed | 0 |
| Findings | 2 High, 2 Medium, 5 Low |
| Overall technical verdict | Partially functional |
| Overall economic verdict | Not verifiable (not re-probed) |
