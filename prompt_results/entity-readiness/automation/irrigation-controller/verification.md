# Verification

Static verification of the `irrigation_controller` audit on 2026-12-28 against the current `src/` and `lat.md/` tree.

- **Evidence classes:** all checks are **source-verified**; no **runtime-probed** claims are made. Committed artifacts were read only as context.
- **No runtime probe executed:** no fixed-seed public-dispatcher run was authorised.
- **Audit parameters:** seed `farmbench`, ruleset `realism_v1`, opening scenario `home_place_40` (`F-001`, 40 acres), horizon 730 days.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences / live caller |
|---|---|---:|---:|---|
| `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES` | yes | yes | yes | profile row 106-118; read by `buyAutomationAsset`, status, effects |
| `src/farmbench/engine/automation-assets.ts#AUTOMATION_ASSET_KINDS` | yes | yes (re-export) | yes | 7+ |
| `src/farmbench/engine/automation-assets.ts#MAX_AUTOMATION_ASSETS` | yes | yes | yes | 63; invariant + purchase |
| `src/farmbench/engine/automation-assets.ts#scaleFor` | yes | yes | yes | 83; called by `scaleForAsset` |
| `src/farmbench/engine/automation-assets.ts#scaleForAsset` | yes | yes | yes | 121; purchase + buy tool refusal |
| `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` | yes | yes | yes | 152; `buy_automation` handler |
| `src/farmbench/engine/automation-assets.ts#useAutomationAsset` | yes | yes | yes | 268; Night `executeAutomationAsset` |
| `src/farmbench/engine/automation-assets.ts#serviceAutomationAsset` | yes | yes | yes | 549; `service_automation` handler |
| `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` | yes | yes | yes | 602; `sell_automation` handler |
| `src/farmbench/engine/automation-assets.ts#automationLoadKw` | yes | yes | yes | 297; status + tests |
| `src/farmbench/engine/automation-assets.ts#automationLoadWithinBackup` | yes | yes | yes | 305; Night + status |
| `src/farmbench/engine/automation-assets.ts#assetForRule` | yes | yes | yes | 381; Night + `boundAssetIdsForRules` |
| `src/farmbench/engine/automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT` | yes | yes | yes | 700; observation + status + tests |
| `src/farmbench/engine/automation-assets.ts#automationServiceObservation` | yes | yes | yes | 725; live in `get_automation_status` (operations.ts:980) and `observe-views.ts:3867` |
| `src/farmbench/engine/automation-assets.ts#automationAssetConditionAlerts` | yes | yes | yes | 844; live in `operations.ts:981` and `observe-views.ts:7643` |
| `src/farmbench/engine/automation-effects.ts#AUTO_IRRIGATION_UNIFORMITY_GAIN` | yes | yes | yes | 603; read at 641 |
| `src/farmbench/engine/automation-effects.ts#autoIrrigationTuning` | yes | yes | no (private) | 606; live at `applyAutomationEffect` 1018 |
| `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` | yes | yes | yes | 999; Night `executeAutomationAsset` |
| `src/farmbench/engine/automation.ts#runNightAutomations` | yes | yes | yes | 565; called at `scheduler/index.ts:2326` |
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes | yes | 268; Night, status, scoring |
| `src/farmbench/engine/power-system.ts#generatorUsable` | yes | yes | yes | 165; `powerAvailable` |
| `src/farmbench/engine/power-system.ts#advancePowerNight` | yes | yes | yes | 427; `runNightAutomations` 893 |
| `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert` | yes | yes | yes | 914; live in `operations.ts:1086` and `observe-views.ts:7598` |
| `src/farmbench/tools/registry/operations.ts#buyAutomationAsset` | yes | yes (handler inside tool entry) | n/a | 767-829; `buy_automation` |
| `src/farmbench/tools/registry/operations.ts#set_automation` | yes | yes | n/a | 466-612 |
| `src/farmbench/tools/registry/operations.ts#service_automation` | yes | yes | n/a | 882-938 |
| `src/farmbench/tools/registry/operations.ts#get_automation_status` | yes | yes | n/a | 940-990 |
| `src/farmbench/tools/registry/operations.ts#get_power_status` | yes | yes | n/a | 1045-1110 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 83 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 5509; `observe.ts:6488` includes infrastructure automation |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 150; purchase/service/maintenance/labour |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 256; invokes leverage + advanced systems |
| `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` | yes | yes | yes | 1726; work-order completion |
| `src/farmbench/engine/observe-views.ts#projectAutomationView` | yes | yes | yes | 3866; observation |
| `src/farmbench/engine/scheduler/index.ts` (Night call) | yes | n/a | n/a | 2324-2331 |

`autoIrrigationTuning` is intentionally private; its absence from the export list is not a defect (the prior report's “not exported” finding is withdrawn).

## Source files cited

- `src/farmbench/engine/automation-profiles.ts`
- `src/farmbench/engine/automation-assets.ts`
- `src/farmbench/engine/automation.ts`
- `src/farmbench/engine/automation-effects.ts`
- `src/farmbench/engine/power-system.ts`
- `src/farmbench/engine/water-rights.ts`
- `src/farmbench/engine/water-operations.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scheduler/work-orders.ts`
- `src/farmbench/engine/scheduler/machine-capability.ts`
- `src/farmbench/engine/state/advanced-systems-state.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants-advanced-systems.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/run-config.ts`
- `src/farmbench/tools/registry/operations.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts` / `input-schema-fallbacks.json`
- `src/farmbench/engine/scheduler/capacity.ts`
- `src/farmbench/engine/direct-channels.ts`
- `src/farmbench/catalog/data/parcels.json`
- `src/farmbench/catalog/data/equipment.json`

## lat.md references read

| Reference | Resolved | Used for |
|---|---|---|
| `lat.md/scheduler.md` | yes | standing Night automations, capital automation, `no_execution_seam` |
| `lat.md/land-water.md` | yes | water rights, well capacity, pivot uniformity, power |
| `lat.md/weather.md` | yes | field weather, soil water, irrigation timer |
| `lat.md/community-welfare.md` | yes | frost/water herd seams |
| `lat.md/enterprise-economics.md` | yes | capital, compliance |
| `lat.md/scoring.md` | yes | NAV buckets and haircuts |
| `lat.md/finance-night.md` | yes | Night posting |
| `lat.md/environmental-systems.md` | yes | storm outage, infrastructure integration |
| `lat.md/tool-catalog.md` | yes | tool groups |
| `lat.md/tool-domains.md` | yes | schemas/aliases |
| `lat.md/tool-plumbing.md` | yes | dispatcher/handlers |
| `lat.md/tools.md` | yes | registry |
| `lat.md/providers.md` | yes | stale `AUTOMATION_ASSET_WORN_OUT` mapping (IC-08) |
| `README.md` / `CHANGELOG.md` | yes | orientation |

## Result codes and registration checks

- `buy_automation`, `sell_automation`, `service_automation`, `set_automation`, `get_automation_status`, `report_grid_outage`, `get_power_status` each have exactly one registry entry in `operations.ts`.
- All are `agentSafe` (not placeholder) and admitted by `providerVisibleTools`/`availableToolsForState` in the operations group; phases are `M/A/E` for mutations and `*` for status.
- `set_automation`'s provider schema admits `assetId` (`AUTOMATION_HANDLER_ARG_KEYS`) and the numeric/alias rule fields; `sell_automation` has an explicit schema; `buy_automation`, `service_automation`, `get_power_status`, `report_grid_outage` have generated fallback schemas with the read keys.
- No duplicate or shadow registration was found.

## Prior findings status

- I-F1 — **resolved** (live `applyAutomationEffect` switch to `autoIrrigationTuning`).
- A-F1/A-F2/A-F3 — **resolved** (schema, worn-out enabling tool, resale).
- I-F2 — **resolved for execution** (`rule.assetId` passed at `automation.ts:590-593`); narrow binding-mismatch issue reopened as IC-03.

## Remaining uncertainty

- Runtime behavior, the exact fixed-seed field-moisture trajectory and actual season profitability were **not probed**. The economic conclusion is source arithmetic only.
- The opening-scenario pivot prerequisite (IC-01) and the 12,000,000¢ pivot requirement (IC-10) are derived from the persisted opening state and catalog, not from a live dispatcher run.
