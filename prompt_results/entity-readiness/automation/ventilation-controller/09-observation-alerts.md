# 09 — Observation and alerts

## `get_automation_status` (phase `*`)

Publishes `rules`, `ruleAssets` (`automationRuleAssets`), `assetEffects`, `exchange`, `profiles`, `assets` (with `conditionPct`, `wornOut`, `serviceDue`, `enablingTool`), `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`, `labour`, `service` (`automationServiceObservation`), `conditionAlerts` (`automationAssetConditionAlerts`) and `security`.

Gap (finding F-V1): it does **not** publish `lastNight` or a per-asset `lastRun`. Last execution is only visible via `get_power_status.lastNightExecutions` and the observation (`projectAutomationView`).

## `get_power_status` (phase `*`)

Publishes `power`, `available`, `generatorKw`, `generatorFuelL`, `autoTransfer`, `installedSwitchConditionPct`, `lowReserveNights`, `lowReserveAlert` (`lowGeneratorReserveAlert`), export quote, and `lastNightExecutions` (`extendedSystems.lastAutomationNight`). It also validates and meters an optional `generatedKwh` argument (the previously-missing fallback schema entry is present).

## `buildObservation` / `observe-views`

- `projectAutomationView(state)` is attached as `observation.automation`: rules, catalog, and per-asset `{conditionPct, serviceDue, wornOut, serviceCostCents, serviceDueDay, powerKw, powered, ruleKind, ruleBound, linkedId, hoursSavedPerDay, hoursStillRequiredPerDay, enablingTool, lastRun}` plus `lastNight` executions.
- `observation.power` includes `installedAutomationLoadKw`, `generatorReserveHours`, `pausedAutomation`, `criticalLoads[].powered`.
- The alert fan-in includes `automationAssetConditionAlerts(state)` (`AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT`, `enablingTool: 'service_automation'`) and `lowGeneratorReserveAlert(state)` (`GENERATOR_LOW_RESERVE`, `enablingTool: 'refuel_generator'`).

## Re-check of the "test-only callers" claim

| Helper | Non-test callers |
|---|---|
| `automation-assets.ts#automationServiceObservation` | `operations.ts#get_automation_status`, `observe-views.ts#projectAutomationView` (used by `buildObservation`) |
| `automation-assets.ts#automationAssetConditionAlerts` | `observe-views.ts` alert fan-in, `operations.ts#get_automation_status` |
| `power-system.ts#lowGeneratorReserveAlert` | `observe-views.ts` alert fan-in, `operations.ts#get_power_status` |

**Refuted** — all three have live, non-test callers.

## Evidence matrix

| Disclosure | Source symbol | Evidence |
|---|---|---|
| Condition/service/load/rule in status | `operations.ts#get_automation_status` | source-verified |
| Load/alerts/last execution in power status | `operations.ts#get_power_status` | source-verified |
| Observation automation + power slices | `observe-views.ts#projectAutomationView` | source-verified |
| Condition & reserve alerts in observation | `observe-views.ts` alert fan-in | source-verified |
| Last execution missing from status | `operations.ts#get_automation_status` | source-verified (finding F-V1) |

**Stage verdict:** Partially functional (source-verified) — one Low disclosure gap (F-V1). Runtime not re-probed.

**Post-implementation update (2026-12-31):** F-V1 is fixed. `get_automation_status` now publishes `lastNight` and per-asset `lastRun`; covered by `tests/unit/entity-readiness/automation-ventilation-controller.test.ts`. Stage verdict is now fully functional for this scope.
