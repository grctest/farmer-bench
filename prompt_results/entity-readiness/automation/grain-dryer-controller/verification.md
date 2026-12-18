# Verification - grain dryer controller (`grain_dryer_controller`)

## What was verified

Every material claim in this pack carries one evidence class:

- **source-verified** - read from current `src/` (registry entries, handlers, engine mutations, constants, gates, callers).
- **source-derived** - arithmetic over published engine/catalog constants (for example the service-NAV ratio or the fuel-versus-fee comparison). It can prove an impossibility or an imbalance; it cannot prove that a dispatcher path succeeds.
- **committed-artifact** - a checked-in artifact or catalog row (for example the grain-handling drying-fee band or a test fixture that constructs `state.dryer`).
- **runtime-probed** - an executed run. **Nothing in this pack has this class.**
- **historical** - an earlier audit statement, cited only for finding-ID continuity.

This is a source-only audit. No `bun test`, no full check chain, no live model provider and no dispatcher probe were run. Runtime behavior is **not re-probed**.

## Reasoning parameters

No fixed-seed run was executed. Where a run is reasoned about, these parameters are used and named on the page:

| Parameter | Value | Source |
|---|---|---|
| Seed | `1` (fixed-mode fallback) | `src/farmbench/settings.ts#resolveSeed` |
| Night automation seed | `farmbench` (default) | `src/farmbench/engine/automation.ts#runNightAutomations` |
| Ruleset | `realism_v1` | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Opening scenario | canonical `standard` (40-acre leased field F-001, 10,000,000c cash) | `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`, `src/farmbench/engine/scenario.ts#buildStartingState` |
| Horizon | 365 days / 1,460 ticks | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR` |

## Source and corpus inspected

Full non-test Markdown under `lat.md/` (58 files, including `scheduler.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `land-water.md`, `weather.md`, `community-welfare.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `tools.md`, `state-seams.md`, `state-model.md`, `season-workflows.md`, `precision-agronomy.md`, `crops.md`, `crop-operations.md`, `livestock.md`, `livestock-systems.md`, `events-markets.md`, `marketing-channels.md`, `machinery-labor.md`, `finance.md`, `invariants.md`, `simulation.md`, `architecture.md`, `design-decisions.md`, `engine-support.md` and the remaining domain pages), plus root `README.md` and `CHANGELOG.md`.

Pack-specific source inspected:

- `src/farmbench/engine/automation-profiles.ts` - `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES`, `AUTOMATION_POWER_KW`, `automationRepairCostCents`.
- `src/farmbench/engine/automation-assets.ts` - `MAX_AUTOMATION_ASSETS`, `scaleFor`, `scaleForAsset`, `buyAutomationAsset`, `useAutomationAsset`, `automationLoadKw`, `automationLoadWithinBackup`, `pausedAutomationAssetsForState`, `assetForRule`, `boundAssetIdsForRules`, `automationLabourHoursForState`, `chargeAutomationAnnualMaintenance`, `serviceAutomationAsset`, `sellAutomationAsset`, `AUTOMATION_SERVICE_DUE_CONDITION_PCT`, `automationServiceObservation`, `AUTOMATION_ASSET_EFFECTS`, `automationRuleAssets`, `AUTOMATION_EXCHANGE_CAPABILITIES`, `automationAssetConditionAlerts`.
- `src/farmbench/engine/automation.ts` - `runNightAutomations`, `executeAutomationAsset`, `chargeAutomationLabourNight`.
- `src/farmbench/engine/automation-effects.ts` - `AUTO_DRYER_TARGET_MOISTURE_PCT`, `autoGrainDrying`, `settleNightDriedLot`, `applyAutomationEffect`.
- `src/farmbench/engine/drying.ts` - `DryerState`, `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `MAX_DRYER_BUSHELS_PER_CALL`, `DRYER_FUEL_GALLONS_PER_BU_PER_POINT`, `clearWetClockIfDry`, `planDryerBatch`, `dryerBatchFuelGallons`, `grainNightShrinkLoss`, `effectiveGradeForLot`, `MYCOTOXIN_RISK_COEFFICIENT`, `MAX_DRYING_AIR_TEMP_C`.
- `src/farmbench/engine/power-system.ts` - `powerAvailable`, `generatorUsable`, `installedAutomationLoadKw`, `generatorReserveHoursForState`, `advancePowerNight`, `installGenerator`, `lowGeneratorReserveAlert`, `reportGridOutage`, `POWER_LOAD_SHEDDING_MODE`.
- `src/farmbench/tools/registry/operations.ts` - `set_automation`, `buy_automation`, `sell_automation`, `service_automation`, `get_automation_status`, `report_grid_outage`, `get_power_status`.
- `src/farmbench/tools/registry/storage.ts` - `refuelDryer`, `dryBatch`, `resolveDryer`, `dryerIsServiced`, `withDryerFuelBurned`.
- `src/farmbench/engine/infrastructure-assets.ts` - `INFRASTRUCTURE_ASSET_KINDS`, `serviceDryer`, `dryerServiceAdjustedBatch`, `DRYER_SERVICE_COST_CENTS`.
- `src/farmbench/engine/machinery.ts` - `dryerResaleValueCents`, `dryerAuctionSettlement`, `withDryerDisposed`.
- `src/farmbench/engine/state/types.ts` - `DryerAssetState`, `ExtendedFarmSystems.dryer`, `dryingBatches`.
- `src/farmbench/engine/state/invariants.ts`, `invariants-extra.ts` (`assertDryerAssetState`, `assertLeverageState`), `invariants-advanced-systems.ts` (`assertAutomation`).
- `src/farmbench/engine/scoring.ts` - `automationCapitalCents`, `FORCED_LIQUIDATION_HAIRCUTS`, `NAV_BUCKET_BASES`, `NAV_BUCKET_PRODUCERS`.
- `src/farmbench/engine/observe-views.ts` - `projectAutomationView`, `projectInfrastructureView`, alert fan-in.
- `src/farmbench/engine/observe-alerts.ts` - `NOTICE_TOOL_BY_CODE`.
- `src/farmbench/engine/scheduler/index.ts` - the Night `runNightAutomations` call.
- `src/farmbench/engine/tick.ts` - `CANONICAL_SYSTEM_ORDER`.
- `src/farmbench/engine/clock.ts` - `PHASE_WINDOWS`.
- `src/farmbench/engine/scenario.ts` - opening field (40 acres) and opening structures/inventory.
- `src/farmbench/tools/input-schema-fallbacks.ts` + `input-schema-fallbacks.json` - provider key surface for `buy_automation`/`set_automation`.
- `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/tool-codes.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/tools/registry.ts` - alias normalization, result codes and schema projection.
- `src/farmbench/engine/state/advanced-systems-state.ts` - `AUTOMATION_RULE_KINDS`, `AutomationRuleState`.

## Probes

None. No dispatcher probe was authorized and none was run, so every dynamic path is marked **not re-probed**. The 365-day reasoning in stage 12 is arithmetic on source constants, not a simulated year.

## Findings consolidation

- Critical 1: GDC-01.
- High 2: GDC-02, GDC-03.
- Medium 9: GDC-04, GDC-05, GDC-06, GDC-07, GDC-08, GDC-09, GDC-10, GDC-11, GDC-12.
- Low 9: GDC-13 through GDC-21.

Prior IDs: `DC-WORNOUT-MAP` is re-verified as GDC-06 (still reproduces, now source-verified). `DC-PROVISIONAL-FALLBACK` is narrowed to GDC-15: the controller returns `AUTOMATION_NO_DRYER` before any fallback when the dryer is absent, so the earlier broad claim is refuted; the unit drift remains for a persisted dryer missing optional fields. Prior reports are historical and cannot establish current status.

## Limits

Source inspection proves registration, wiring and arithmetic. It cannot prove that a seeded dispatcher path succeeds, that a 365-day run terminates cleanly, or that an agent finds the path in a real session. Economic conclusions are arithmetic on published constants, not a profitable seed. No runtime result is claimed anywhere in this pack.
