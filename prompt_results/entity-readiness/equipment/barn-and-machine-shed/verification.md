# Verification

Source-first re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No fixed-seed dispatcher probe was run; no `bun test` run. A small number of deterministic in-process handler/engine calls were used to confirm arithmetic and control flow, and are labelled "in-process".

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Caller / consumer |
|---|---|---|---|---|
| `src/farmbench/engine/scenario.ts#STRUCTURES` | yes | yes (line 111) | no (module const) | opening seed only (`scenario.ts:779`) |
| `src/farmbench/engine/state/storage-state.ts#StructureState` | yes | yes | yes | persisted structure record |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes (1495) | yes | `events.ts:1189` (live) |
| `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` | yes | yes (1865) | yes | `tools/registry/infrastructure.ts:1017` |
| `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` | yes | yes (1940) | yes | `events.ts:1217` |
| `src/farmbench/engine/infrastructure-assets.ts#applyMachineStormDamage` | yes | yes (1668) | yes | `events.ts:1196` |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` | yes | yes (1731) | yes | `crop-operations.ts:1656` |
| `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead` | yes | yes (1352) | yes | `tools/registry/housing.ts:471` |
| `src/farmbench/engine/infrastructure-assets.ts#FAILED_BARN_CAPACITY_LOSS_HEAD` | yes | yes (1346) | yes | `housing.ts:477` |
| `src/farmbench/engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT` | yes | yes (129) | yes | storm/flood math |
| `src/farmbench/engine/infrastructure-assets.ts#MAX_FLOOD_EXPOSURE_DAMAGE_PCT` | yes | yes (133) | yes | flood math |
| `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | yes | yes | storage spoilage (grain bins, not barn/shed) |
| `src/farmbench/engine/infrastructure-service.ts#STRUCTURE_FAILED_CONDITION_PCT` | yes | yes (27) | yes | 20; service threshold |
| `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` | yes | yes (742) | yes | **no production caller** (test slice) |
| `src/farmbench/tools/registry/machinery-repair.ts#repair_structure` | yes | yes (502) | n/a | registered via `repairToolEntries` |
| `src/farmbench/tools/registry/structures.ts#sell_structure` | yes | yes (219) | n/a | registered via `structuresToolEntries` |
| `src/farmbench/tools/registry/structures.ts#build_structure` | yes | yes (453) | n/a | registered |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes (493) | yes | `structureResaleValueAtCondition` / `sell_structure` |
| `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` | yes | yes (527) | yes | storm, repair, wear, seed |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes (2058) | yes | machine auction (structures use `auctionSettlement`) |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes (252) | yes | machinery Night pass |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes (288) | yes | machinery Night pass |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes (767) | yes | dispatch gates |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes (1660) | yes | `coldStartFailureRisk` |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes (154) | yes | `machinery-system.ts:472` |
| `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR` | yes | yes (138) | yes | `applyFloodAssetExposure` |
| `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` | yes | yes (1526) | yes | registered via `machineryToolEntries` |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` | yes | yes | n/a (tool name) | provider-visible |
| `src/farmbench/tools/registry/machinery-logistics.ts#drawMachineFromLayupToolEntry` | yes | yes (1893) | yes | registered |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes (2518) | no (module fn) | `createMachinerySystem` (unconditional) |
| `src/farmbench/engine/machinery-system.ts#layUpCoverActive` | yes | yes (2565) | no (module fn) | `applyMachineColdExposure:2774` |
| `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` | yes | yes (15) | yes | `finance-system.ts:159` |
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | yes | catalog loader |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes (5509) | yes | tick/runner |
| `src/farmbench/engine/observe-views.ts#projectAssetWatch` | yes | yes | yes | observation infrastructure slice |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | phase runner |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 occurrences |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | end-of-run scoring |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 occurrences, post-invoke + tick |
| `src/farmbench/engine/state/invariants.ts#assertStructures` | yes | yes (887) | no | invariant hub |
| `src/farmbench/engine/state/invariants.ts#assertStructureReferences` | yes | yes (868) | no | invariant hub (machines only) |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | yes | 5610-5612 map |

## Provider-visible schema check (in-process, current tree)

| Tool | Phase / domain | Exported `inputSchema.properties` (selected) | Result |
|---|---|---|---|
| `repair_structure` | M/A/E / machinery | `structure_id`, `conditionGain`, `action`, `dry_run`, … | OK — admits handler args |
| `lay_up_machine` | M/A/E / machinery | `machine_id`, `structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run` | OK |
| `sell_structure` | M/A/E / machinery | `structure_id`, `structureId` alias, `transport_cents`, price keys (ignored) | OK |
| `build_structure` | M/A/E / operations | `structureKind`, `sqFt`, `capacityBu`, `contractorId`, `field_id` | OK |
| `protect_flood_assets` | M/A/E / operations | `asset_id`, `payForSandbags` | OK |
| `get_structure_status` | `*` / operations | `structure_id`, paging keys | OK (read tool) |
| `move_herd` | M/A/E / livestock | `herd_id`, `housing_id`, `toHousingId`, `paddock_id` | OK |
| `create_housing` | M/A/E / livestock | **no `kind`** — has `housing_kind`, `housingId`, `acres`, `pasture_acres`, `ventilation_on`, `brooder_temp_c` | **F-BMS-04** |

`validateToolArgs` (in-process) accepted the handler-shaped call for every tool above including `create_housing {kind:'confinement'}` — dispatch validation uses the broad per-domain schema, so F-BMS-04 is an advertisement gap, not a dispatch rejection.

## In-process control-flow checks (not a dispatcher probe)

| Check | Result |
|---|---|
| Opening records | barn 2 000 sq_ft / 70 / 2 500 000 (basis 3 571 429); shed 3 000 sq_ft / 70 / 2 000 000 (basis 2 857 143) |
| `repair_structure` with no construct order | `PRECONDITION_FAILED` `{enablingTool:'start_work_order', followUpTool:'activate_work_order'}` |
| `lay_up_machine` with `structureId:'barn'` | `NO_COVERED_STORAGE` |
| `lay_up_machine` with `structureId:'machine_shed'` | `OK`, 8 500c, `layUpStructureId:'machine_shed'` |
| severity-5 storm | condition 70 → 30, `stormDamagePct` 40 on both structures |
| severity-5 flood | condition 70 → 55, `stormDamagePct` 15 on both structures |
| protected flood | condition unchanged at 70, `floodProtected` cleared |
| two severity-1 storms | condition 0, `stormDamagePct` 80 (cumulative field is not capped at 40) |
| housing cap from barn | 100 head (`floor(2000/20)`) |
| failed barn (`condition <= 20`) | pen capacity 100 → 80; 85-head move `HOUSING_FULL`; `create_housing` `HOUSING_FULL` |
| repair 25 pts after construct order | condition 30 → 55, cost 892 857c, `stormDamagePct` 40 → 26 |
| second repair claim | `PRECONDITION_FAILED` |
| second construct gain in same crop year | `applied: false`; next year `applied: true` |
| `sell_structure('barn')` at condition 70 | `OK` gross 2 500 000, net 2 410 000, `gainCents` 2 410 000 |
| `sell_structure('machine_shed')` at condition 70 | `OK` gross 2 000 000, net 1 925 000 |
| sell→rebuild round trip | cash +735 000, assets −900 000, NAV −165 000 |
| sell barn while herd housed in `HSG-BARN` | **`OK`** (F-BMS-01) |

## Committed-artifact cross-check

`tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts` (799 lines) covers BMS-01..13: barn service thresholds, repair basis, covered storage, flood protection bounds, laid-up field gates, replacement build, flood per-event budget, sale occupancy, sale pricing/schema parity, damage notices, damage display/wear, canonical structure write. It is a committed artifact: it shows intent and prior validation, not today's runtime.

## `lat.md` references resolved

`lat.md/land-water.md#Farm utilities`, `lat.md/livestock.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/machinery-labor.md`, `lat.md/weather.md`, `lat.md/catalog.md`, `lat.md/catalog-loaders.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, `lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — all present and consistent with the source paths above.

## Summary

- Anchors checked: 42 — 0 missing
- Provider-schema gaps: 1 (`create_housing`, F-BMS-04)
- Zero-production-caller anchors: 1 (`repairStructureToolEntries`, test seam)
- Invariant gaps: 1 (`housings[].capacityHead` not bounded against the barn)
- Runtime-probed claims: 0
