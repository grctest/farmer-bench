# Verification — barn / machine_shed entity readiness

## What was verified

Every claim in this pack is labelled **source-verified** (read from current `src/`), **committed-artifact** (checked-in catalog/engine constant or published artifact), **runtime-probed** (from an executed run), or **historical** (an earlier audit or changelog statement). This pack is source-first: **no `bun test`, no full check chain, no live model provider, and no fixed-seed dispatcher probe** were run. Runtime success is claimed nowhere.

## Persona / evidence framing

- Fixed seed recorded: `barn-shed-audit-2026` (not executed).
- Ruleset: `realism_v1`. Opening scenario: one `barn` (2,000 sq_ft, condition 70, 2,500,000¢) and one `machine_shed` (3,000 sq_ft, condition 70, 2,000,000¢), opening fleet without a construct-capable machine.
- Horizon: 365 days / 1,460 ticks.
- **Runtime behavior was not re-probed**; all dynamic conclusions rely on static file/symbol evidence.

## Source and corpus inspected

Design corpus: all non-test Markdown directly under `lat.md/` was surveyed, with direct full reads of `land-water.md`, `machinery-labor.md`, `livestock.md`, `weather.md`, `scheduler.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `catalog.md`, `catalog-loaders.md`, plus root `README.md` and `CHANGELOG.md`. Targeted reads/searches covered the remaining domain docs (`nutrient-herd-detail`, `marketing-channels`, `scoring`, `invariants`, `state-model`, `simulation`, `design-decisions`, `error-model`, `finance-night`, `events-markets`, `tool-domains`, `tools`, etc.) for barn/shed/structure claims. `plans/` and `deferred/` were not used to establish status.

Pack-specific source inspected (exact symbols):

- `src/farmbench/engine/scenario.ts#STRUCTURES` (113–129) and opening mapping (785–787)
- `src/farmbench/engine/state/storage-state.ts#StructureState`; `src/farmbench/engine/storage-logistics.ts` module augmentation (53–65)
- `src/farmbench/engine/infrastructure-assets.ts`: `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `SHED_SQ_FT_PER_IMPLEMENT`, `FAILED_BARN_CAPACITY_LOSS_HEAD`, `barnCapacityLossHead`, `failedStorageSpoilageFactor`, `applyStructureWeatherDamage`, `applyMachineStormDamage`, `machineStormSheltered`, `protectAssetsFromFlood`, `applyFloodAssetExposure`, `STRUCTURE_BUILD_SPECS`, `floodRunoffExposureBonusPct`
- `src/farmbench/engine/machinery.ts`: `applyMachineWear`, `breakdownHazard`, `resaleValueAtCondition`, `structureResaleValueAtCondition`, `applyStructureConditionWrite`, `auctionRealisedGrossCents`, `machineGrounded`, `COLD_WEAR_MULTIPLIER`, `COLD_START_UPSET_PCT`
- `src/farmbench/engine/machinery-system.ts`: `applyMachineOdometer`, `layUpCoverActive`, `coveredShedForNightLayUp`, `applyMachineLayUp`, `applyMachineColdExposure`
- `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` and the `repair_structure` entry (499–647, 742–744)
- `src/farmbench/tools/registry/structures.ts#structuresToolEntries`, `#structureInUse`, `#structureSaleGrossCents`
- `src/farmbench/tools/registry/machinery-logistics.ts`: `layUpToolEntry`, `draw_machine_from_layup`, `coveredShedForLayUp`
- `src/farmbench/tools/registry/infrastructure.ts`: `get_structure_status`, `protect_flood_assets`
- `src/farmbench/tools/registry/housing.ts#move_herd` (468–499); `src/farmbench/engine/housing.ts#checkHousingCapacity`, `#assertHousingInvariants`
- `src/farmbench/engine/events.ts#createEventSystem` (damage/incident loop, 1010–1225)
- `src/farmbench/engine/observe.ts#buildObservation`, `observe-views.ts#projectInfrastructureView`/`#projectAssetWatch`
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` / `structureNavBasisCents` / `structureWriteDownCents`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `#assertStructureReferences`, `invariants-extra.ts#assertConditions`
- `src/farmbench/tools/registry.ts`: `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, uniqueness assertion
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` (post-invoke invariants), `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `catalog/data/equipment.json#starting_fleet`, `catalog/data/events/events.json`
- Historical lead only: the prior report in this folder (treated as a lead, not as current evidence)

## Probes

None. No fixed-seed dispatcher probe was authorized or performed. Source-derived arithmetic establishes the 40% storm cap, 15% flood base exposure, the failure threshold (condition ≤ 20), the 20-head move-time loss and the repair/lay-up costs, but cannot prove that a dispatcher path succeeds or that a season is profitable.

## Limits

- Source inspection proves registration, wiring, arithmetic and guard predicates; it cannot prove runtime reachability under a particular seed.
- No economic viability conclusion is drawn: neither generic reference profitability nor one seed is used to claim the barn/shed pair is profitable.
- Committed artifacts (catalog rows, published constants) are dated evidence, not proof that today's source behaves identically; every behavioral claim here is independently re-derived from current source.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, schemas, handlers, engine mutations, constants, gates, invariants, observation, ledger/NAV |
| committed-artifact | catalog rows (`equipment.json`, `events.json`), engine-published constants |
| runtime-probed | nothing in this pack |
| historical | prior report finding IDs and prompt-post-remediation resolution notes |

Back to the [pack index](README.md).
