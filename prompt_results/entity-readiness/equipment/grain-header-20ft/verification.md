# Verification — `grain_header_20ft` entity-readiness audit

## Evidence classes

Every material claim is labelled **source-verified** (read from current `src/`), **committed-artifact** (checked-in catalog/data), **runtime-probed** (an executed run), or **historical** (earlier audit/changelog). This is a **source-only audit**: no `bun test`, no check chain, no live model provider, and **no fixed-seed dispatcher probe** were run. The optional probe was skipped per operator instruction; runtime behavior was **not re-probed**. No claim here asserts that a dispatcher path succeeds.

## Persona / seed / ruleset / opening / horizon

- Fixed seed (recorded, not executed): `grain-header-20ft-audit-2026`
- Ruleset: `standard`; opening scenario: standing small-grain farm, opener `grain_header_20ft` at condition 60 with catalog resale anchor 800,000¢; horizon: 365 run-days / 1,460 ticks, second season (`yearIndex 1`) considered for durability.
- Header numbers are resolved from source: new 2,800,000¢ / used 1,470,000¢ / lease 63,000¢ per month / 7-day new-purchase lead — not from the persona text.

## Source and corpus inspected

Required design corpus (non-test Markdown directly under `lat.md/`, plus root `README.md` and `CHANGELOG.md`) was read source-first, with emphasis on: `machinery-labor`, `catalog`, `catalog-loaders`, `catalog-domains`, `crop-operations`, `scheduler`, `weather`, `finance`, `marketing-channels`, `events-markets`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools`, `simulation`, `state-model`, `invariants`, `public-api`/`api-barrels` (module map). `plans/` and `deferred/` were not used to establish status. Tests were not run.

Pack-specific source inspected (exact files/symbols):

- `catalog/data/equipment.json` (`grain_header_20ft`, `corn_header_8row`, `starting_fleet`)
- `catalog/equipment.ts#parseEquipmentCatalog`, `#validateMachine`
- `catalog/grain-handling.ts#loadGrainHandlingCatalog`
- `engine/machinery.ts`: `applyMachineWear`, `breakdownHazard`, `headerBreakageHazard`, `machineGrounded`, `machineFuelBurnL`, `repairDowntimeDays`, `machineRepairQuote`, `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement`, `checkMachineConfigure`, `headerCoversCrop`, `HEADER_SWITCH_HOURS`, `COMBINE_SETTING_WINDOWS`, `combineRotorLossPct`, `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`
- `engine/machinery-system.ts`: `createMachinerySystem`, `applyCombineLoss`, `applyMachineOdometer`, `applyMachineColdExposure`, `applyDeliveryNotices`
- `engine/harvest.ts`: `combineLossFromSettings`, `headerMismatchOutcome`, `headerMismatchAtOrder`, `rockIngestionOutcome`, `harvestToInventory`, `hasCombineLossApplied`
- `engine/crop-completion-harvest.ts#applyHarvestCompletion`; `engine/crop-quality.ts#harvestGradeForCrop`
- `engine/storage-logistics.ts#storageCapacityAvailable`, `#advanceWetHoldingClocks`; `engine/drying.ts#binEntryAllowed`; `engine/market-system.ts` wet-clock caller
- `engine/infrastructure-assets.ts#applyMachineStormDamage`, `#applyStructureWeatherDamage`, `#protectAssetsFromFlood`, `#machineStormSheltered`
- `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts` machine/lodging/cold alerts
- `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants`
- `tools/registry/machinery.ts#machineryToolEntries` (buy/sell/status), `machinery-repair.ts#repairToolEntries`, `machinery-configure.ts#resolveFleetBinding`/`configureMachineToolEntry`, `machinery-logistics.ts#layUpToolEntry`, `machinery-auction.ts#auctionToolEntries`, `storage.ts#storageToolEntries`, `registry-work-orders.ts`, `registry-work-order-harvest.ts`, `registry-work-order-activation.ts`, `registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`/`availableToolsForState`
- `tools/input-schema-fallbacks.ts`/`.json` (`recommendationId`, `headerId`, generated schemas)
- `runner/dispatcher.ts#invokeTool`/`invokeToolCore` (post-invoke invariants), `runner/tool-validation.ts#validateToolArgs`
- Prior report in the target folder (read as historical lead only; all current claims re-derived from source).

## Probes

None. No dispatcher probe was authorized, so every dynamic path is marked not re-probed. No test command was executed.

## Limits

Source inspection proves registration, wiring, arithmetic and static gates; it cannot prove that a seeded dispatcher path succeeds or that a 365-day season is profitable. Economic conclusions are arithmetic on published catalog/engine constants (notably the used-unit NAV drop 1,470,000¢ → 609,000¢ and the 0.9% loss at rated speed), not a profitable seed. `scoreFarmRun`/`assertStateInvariants` behaviour at a real year boundary was not exercised.

## Evidence-class usage

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, callers, once-keys |
| committed-artifact | catalog rows (`equipment.json`), price/lead-time/scope figures, opening fleet |
| runtime-probed | nothing in this pack |
| historical | prompt-note IDs and the prior report, used only as leads; resolved items re-verified in current source |
