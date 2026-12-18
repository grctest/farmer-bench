# Verification — The grain-dryer operator (`grain_dryer`)

## What was verified

Every material claim in this pack is labelled **source-verified** (read from current `src/`), **committed-artifact** (catalog row or checked-in artifact), **runtime-probed** (from an executed run), or **historical** (earlier audit / changelog). This pack is a source-only audit: no `bun test`, no check chain, no live model provider and no fixed-seed dispatcher probe were run (operator forbade tests and did not authorize the optional probe). Runtime success is never claimed.

## Sources inspected

**Shared design corpus (source-first):** all non-test Markdown directly under `lat.md/` (read or grepped, excluding `lat.md/tests/**` and `lat.md/.cache/**`), with focus on `crop-operations.md#Hauling and storage`, `crops.md#Crop quality and rotation memory`, `finance.md`, `events-markets.md`, `machinery-labor.md`, `scheduler.md`, `weather.md`, `land-water.md#Farm utilities`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `persistence.md`, `invariants.md`, `scoring.md`, plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish current status.

**Pack-specific current source (all **source-verified**):**

| Area | Symbols / files read |
|---|---|
| Drying core | `src/farmbench/engine/drying.ts` — `DryerState`, `dryerBatchOnceKey`, `recordFinishedDryingBatch`, `assertDryingBatchState`, `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `MAX_DRYER_BUSHELS_PER_CALL`, `DRYER_FUEL_GALLONS_PER_BU_PER_POINT`, `dryingCostCents`, `safeStorageMoisture`, `estimateDrying`, `dryGrainLot`, `dryerBatchHours`, `dryerBatchFuelGallons`, `dryerFuelCostCents`, `planDryerBatch`, `aerationEquilibriumMoisturePct`, `aeratedMoisturePct`, `MYCOTOXIN_RISK_COEFFICIENT`, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `mycotoxinRiskIndex`, `effectiveGradeForLot`, `binEntryAllowed`, `MAX_DRYING_AIR_TEMP_C`, `heatDamageShare`, `cropHeatDamageShare`, `commercialDryingFeeCents` |
| Storage logistics | `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier`, `#storageCapacityAvailable`, `#storedQuantityInStructure`, `#advanceWetHoldingClocks` |
| Crop quality | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `#grainGradeAfterStorageDays`; live callers in `agronomy.ts#2196` and `market-system.ts#248` |
| Storage tools | `src/farmbench/tools/registry/storage.ts` — `storageToolEntries`, `dryBatch`, `refuelDryer`, `resolveDryer`, `dryerIsServiced`, `withDryerFuelBurned`, `dryingRateCentsPerBu`, `recordDryingBatch`, `estimateStorage`, `storageIntakeRuleReadout`, `estimateDrying` caller |
| Automation | `automation-profiles.ts#AUTOMATION_ASSET_KINDS/#AUTOMATION_ASSET_PROFILES`, `automation-assets.ts#scaleForAsset/#buyAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoGrainDrying/#settleNightDriedLot/#applyAutomationEffect`, `automation.ts#runNightAutomations`, `operations.ts#buy_automation/#set_automation`, `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` |
| Fixed asset | `state/types.ts#DryerAssetState`, `state/invariants-extra.ts#assertDryerAssetState`, `scenario.ts#buildStartingState/#STRUCTURES`, `catalog/**` (no `grain_dryer` row), `machinery.ts#dryerResaleValueCents/#dryerAuctionSettlement/#withDryerDisposed/#resaleValueAtCondition/#auctionRealisedGrossCents` |
| Weather / exposure | `infrastructure-assets.ts#applyStructureWeatherDamage/#protectAssetsFromFlood/#dryerServiceAdjustedBatch/#serviceDryer`, `events.ts#createEventSystem` caller |
| Observation / ledger / scoring / invariants | `observe.ts#buildObservation` (no dryer tokens), `observe-alerts.ts` enabling-tool map, `observability.ts#PROVISIONAL_WARM_GRAIN_TEMP_C`, `tick.ts#runTick`, `ledger.ts#postLedgerEntry/#postOnceKeyedLedgerEntry/#hasLedgerOnceKey`, `scoring.ts#scoreFarmRun` (no dryer bucket), `state/invariants.ts#assertStateInvariants` (calls `assertDryingBatchState`/`assertDryerAssetState` at lines 235-236), `runner/dispatcher.ts#invokeTool` line 1620 post-invoke invariant |
| Schemas | `tools/input-schema-fallbacks.json#manage_storage/#buy_automation`, `tools/input-schema-fallbacks.ts#fallbackArgKeysFor/#DEALER_HANDLER_ARG_KEYS`, `tools/registry.ts#fallbackInputSchema/#validationSchemaFor/#mutationToolArgKeys/#VALIDATION_ARG_KEYS`, `runner/tool-validation.ts#validateToolArgs` |

**Committed-artifact evidence:** `CALIBRATED_MACHINERY.dryingFuelGalPerBuPerPoint` band in `calibrated-livestock.ts`, grain-handling catalog profile rates (`propane_gal_per_bu_per_moisture_point`), and the `PROVISIONAL_*` constants in `drying.ts`/`storage.ts`. These are checked-in source constants treated as published authorities, not runtime results.

**Historical evidence:** the prior pack in this folder and the prompt's "Current implementation notes (post-remediation)" were used only as leads and for the "Resolved since prior audit" section; they do not establish current status.

## Probes

None. No fixed-seed public-dispatcher probe, no test run, no live model. Every dynamic path is therefore **not re-probed**; statements about dispatcher success, profitability and durability are explicitly withheld.

## Limits

- Source inspection proves registration, wiring, arithmetic and rejection codes; it cannot prove a seeded dispatcher path succeeds or that a 365-day run is profitable.
- The chosen persona seed `farmbench-audit-grain-dryer-2026`, `standard` ruleset, default opening (40-acre `F-001`, no dryer) and 365-day horizon were **recorded but not executed**.
- A source-only audit can prove the GD-06/GD-CTRL/GD-RECOVERY/GD-WEATHER defects because they are absent callers/state fields in current source; it cannot prove that a repaired dryer would be economical.
- `_elysia`/`_astro` observations of `state.dryer` exist but are unreachable because no source creates the asset.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | registry entries, handlers, engine mutations, constants, gates, callers, invariant checks |
| committed-artifact | catalog/calibration constants and provisional bands |
| runtime-probed | nothing in this pack |
| historical | earlier audit IDs and the prompt's resolved-items notes |

Back to the [pack index](README.md).
