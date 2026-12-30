# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No `bun test`, no full check chain, no live model provider, and no fixed-seed
dispatcher probe were run. All claims are **source-verified** (or marked
otherwise). Provider schemas were inspected by importing `exportToolSchemas`
from the current tree; no farm state was constructed and no tool was invoked.

## Provenance recorded for the intended 365-day plan

| Field | Value | Source |
|---|---|---|
| Seed | none executed (no fixed-seed probe authorised) | — |
| Ruleset | `realism_v1` | `state/advanced-systems-state.ts` line 18 (only `RulesetId`) |
| Opening scenario | canonical `createRun` opening (Story County catalog opening) | `engine/scenario.ts` |
| Horizon | 365 crop-year days, 4 phases/day | `DAYS_PER_CROP_YEAR`, `PHASE_WINDOWS` |

## Source symbol anchors (from the prompt)

| Anchor | File | Symbol | Exported | Evidence |
|---|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | source-verified |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | source-verified |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | source-verified |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | source-verified |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry/operations.ts#operationsToolEntries` | yes | yes | yes | source-verified |
| `src/farmbench/engine/power-system.ts#reportGridOutage` | yes | yes | yes | source-verified |
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes | yes | source-verified |
| `src/farmbench/engine/power-system.ts#advancePowerNight` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` | yes | yes | yes | source-verified |
| `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` | yes | yes | yes | source-verified |
| `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` | yes | yes | yes | source-verified |
| `src/farmbench/engine/automation.ts#runNightAutomations` | yes | yes | yes | source-verified |
| `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` | yes | yes | yes | source-verified |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | yes | yes | yes | source-verified |
| `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | yes | yes | yes | source-verified |
| `src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet` | yes | yes | yes | source-verified |
| `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | source-verified |
| `src/farmbench/tools/registry/housing.ts#invokeMoveHerd` | yes | yes | **no** (F-08) | source-verified |
| `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds` | yes | yes | yes | source-verified |
| `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | yes | yes | source-verified |
| `src/farmbench/engine/market-system.ts#createMarketSystem` | yes | yes | yes | source-verified |
| `src/farmbench/engine/drying.ts#grainNightShrinkLoss` | yes | yes | yes | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | source-verified |
| `src/farmbench/engine/scoring.ts#automationCapitalCents` | yes | yes | **no** (F-08) | source-verified |
| `src/farmbench/engine/scoring.ts#sensorCapitalCents` | yes | yes | **no** (F-08) | source-verified |
| `src/farmbench/engine/scoring.ts#assembleNav` | yes | yes | **no** (F-08) | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | source-verified |
| `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState` | yes | yes | yes | source-verified |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW` | yes | yes | yes | source-verified |
| `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L` | yes | yes | yes | source-verified |
| `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` | yes | yes | yes | source-verified |
| `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN` | yes | yes | yes | source-verified |

Additional stage symbols verified in this pass:
`automation-profiles.ts#AUTOMATION_ASSET_PROFILES` (generator/irrigation profiles),
`automation.ts#MAX_AUTOMATION_RULES`, `automation-assets.ts#boundAssetIdsForRules`,
`automation-assets.ts#chargeAutomationAnnualMaintenance`,
`automation-assets.ts#useAutomationAsset`,
`power-system.ts#generatorUsable`, `#generatorInfrastructureFactor`,
`#installedAutomationLoadKw`, `#lowGeneratorReserveAlert`,
`#generatorBurnForNight`, `#generatorNightFuelLitres`,
`infrastructure-assets.ts#inspectInfrastructureAsset`, `#repairInfrastructureAsset`,
`#advanceInfrastructureNight`, `#pumpDependentOrdersGate`,
`#applyPumpDependentOrderExposure`,
`tools/registry-work-order-activation.ts#activateOperationWorkOrder`,
`tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`,
`engine/housing.ts` housing capacity gate (lines ~469–495),
`engine/observe-alerts.ts` power/generator deadlines,
`engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`,
`engine/state/invariants-extra.ts#assertLeverageState`.

## Exported provider-schema observations (registry import, not a tool invocation)

| Tool | Exported properties (summary) | Notes |
|---|---|---|
| `get_power_status` | ~230 properties including `generatedKwh` | Global fallback union leak — F-03 |
| `get_automation_status` | `assetId`, `days`, `fromDay`, `limit`, `mode`, `toDay`, `yearIndex`, `zone_id`, `dry_run` | Narrowed read surface |
| `get_infrastructure_status` | `days`, `fromDay`, `inventoryLotId`, `limit`, `mode`, `toDay`, `yearIndex`, `zone_id`, `dry_run` | Narrowed |
| `get_machinery_status` | `cursor`, `days`, `fromDay`, `implement_id`, `limit`, `machine_id`, `mode`, `to_day`, `year_index`, `zone_id`, `dry_run` | Narrowed |
| `buy_automation` | `action`, `assetClass`, `assetId`, `assetKind`, `kind`, `linkedId`, … | Accepts handler keys |
| `report_grid_outage` | ~300 properties including `days`, `cause`, `extend` | Global fallback union leak — F-03 |
| `refuel_generator` | `litres`, `dry_run` | Narrowed |
| `set_automation` | `amount`, `cancel`, `enabled`, `kind`, `rule_id`, `rule_type`, `triggerPct`, `field_id`, `herd_id`, `assetId`, … | Accepts handler keys; canonical snake/camel pair collapsed |
| `sell_automation` | ~300 properties including `assetId` | Global fallback union leak — F-03 |
| `service_automation` | `action`, `assetClass`, `assetId`, `cancelFeeCents`, `conditions`, … | Accepts `assetId` |
| `activate_work_order` | large mutation surface including `machine_id`, `operator_id`, `operator`, `order_id`, `work_order_id`, `id` | Accepts handler keys |
| `get_work_order_resume` | `order_id`, `work_order_id`, `cursor`, `limit`, … | Legacy `pausedKind`/`windowOpen` dropped — F-04 |
| `set_resume_conditions` | `action`, `conditions`, `order_id`, `work_order_id`, … | Accepts handler keys |
| `resume_work_order` | `action`, `machine_id`, `operator`, `operator_id`, `order_id`, `work_order_id` | Accepts handler keys |
| `buy_sensor` | `action`, `field_id`, `quantity`, `sensorId`, `year_index`, … | Accepts handler keys |
| `get_nav_breakdown` | `cursor`, `days`, `from_day`, `limit`, `section`, `to_day`, `zone_id`, … | Read surface |
| `inspect_infrastructure_asset` | `asset_id`, `dry_run` | `assetId` alias accepted by validation |
| `repair_infrastructure_asset` | `asset_id`, `order_id`, `work_order_id`, `dry_run` | Same |
| `get_bin_safety_status` | `bin_id`, `lot_id`, `structure_id`, `grainLotId`, … | Read surface |
| `get_drainage_status` | `field_id`, `days`, `fromDay`, `limit`, … | Read surface |

## Source files cited (all present)

- `src/farmbench/engine/power-system.ts`
- `src/farmbench/engine/automation-assets.ts`
- `src/farmbench/engine/automation-profiles.ts`
- `src/farmbench/engine/automation.ts`
- `src/farmbench/engine/automation-effects.ts`
- `src/farmbench/engine/scheduler/carry-over.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/engine/infrastructure-assets.ts`
- `src/farmbench/engine/infrastructure-service.ts`
- `src/farmbench/engine/market-system.ts`
- `src/farmbench/engine/drying.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants-advanced-systems.ts`
- `src/farmbench/engine/housing.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/registry/operations.ts`
- `src/farmbench/tools/registry/infrastructure.ts`
- `src/farmbench/tools/registry/scheduler.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts`
- `src/farmbench/tools/registry/housing.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry/info-economy.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/schema-extras.ts`
- `src/farmbench/tools/registry-work-order-activation.ts`
- `src/farmbench/engine/crop-completion.ts`

## lat.md references (all resolved)

`lat.md/land-water.md`, `lat.md/scheduler.md`, `lat.md/machinery-labor.md`,
`lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`,
`lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
`lat.md/lat.md`, `lat.md/provenance-integrity.md`, plus root `README.md` and
`CHANGELOG.md`.

## Runtime status

- **Not re-probed**: no fixed-seed public-dispatcher probe, no `bun test`, no
  full check chain, no live model provider.
- The one prior report in this directory claimed no runtime evidence either; that
  report has been replaced by this source-first audit.
- Therefore no stage claims runtime success; only source support (and source-proven
  defects) are asserted.
