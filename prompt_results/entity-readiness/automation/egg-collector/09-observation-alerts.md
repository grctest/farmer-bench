# 09 — Observation and alerts

## Verdict

**Fully functional** for disclosure of condition, load, rule, last execution and next tool. The suspected test-only helpers are confirmed live from source (refuted).

## Evidence matrix

| Check | Source | Result | Evidence |
|---|---|---|---|
| `get_automation_status` | `operations.ts` order 78 | returns `assets` (conditionPct, wornOut, serviceDue, enablingTool), `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`, `labour`, `service`, `conditionAlerts`, `rules`, `ruleAssets`, `assetEffects`, `profiles`, `security` | source-verified |
| `get_power_status` | `operations.ts` order 79.x (`*`) | returns `power` record, `available`, `generatorKw/FuelL`, `autoTransfer`, `installedSwitchConditionPct`, `lowReserveAlert`, export quote | source-verified |
| `buildObservation` | `observe.ts#buildObservation` → `observe-views.ts#buildObservationContext` / `buildObservationTail` | includes `infrastructure.automation` (`projectAutomationView`), `infrastructure.power`, notices, alert fan-in | source-verified |
| Automation desk slice | `observe-views.ts#projectAutomationView` | per asset: `conditionPct`, `serviceDue`, `wornOut`, `serviceCostCents`, `serviceDueDay`, `powerKw`, `powered`, `ruleKind`, `ruleBound`, `lastRun`; plus `catalog`, `lastNight` | source-verified |
| Condition alerts | `observe-views.ts#buildObservationTail` alert fan-in `...automationAssetConditionAlerts(state)` | `AUTOMATION_SERVICE_DUE` / `AUTOMATION_ASSET_WORN_OUT` emitted to agents; enabling tool `service_automation` | source-verified |
| Power alert | `lowGeneratorReserveAlert` appended to alert fan-in and `get_power_status` | `GENERATOR_LOW_RESERVE` with `refuel_generator` | source-verified |
| Advisory notice structured tool | `observe-views.ts#buildObservationTail` notice mapping via `noticeEnablingTool` | `AUTOMATION_RULE_ADVISORY` not in `NOTICE_TOOL_BY_CODE` and emitted without `enablingTool` → passive (EC-F2) | source-verified |
| `automationServiceObservation` callers | `registry/operations.ts` (status) and `observe-views.ts#projectAutomationView` | live, not test-only — **refuted** | source-verified |
| `automationAssetConditionAlerts` callers | `registry/operations.ts` (status) and `observe-views.ts` alert fan-in | live — **refuted** | source-verified |
| `lowGeneratorReserveAlert` callers | `registry/operations.ts` (`get_power_status`) and `observe-views.ts` tail | live — **refuted** | source-verified |

## Trace

- **Public tools:** `get_automation_status`, `get_power_status`, plus `buildObservation` on every tick/agent turn.
- **Handler/engine:** observation helpers read persisted `extendedSystems.automationAssets`, `state.automation`, `extendedSystems.power`, `extendedSystems.lastAutomationNight`.
- **Alerts:** `automationAssetConditionAlerts`, `lowGeneratorReserveAlert`, `noticeEnablingTool` (`NOTICE_TOOL_BY_CODE` maps `AUTOMATION_SERVICE_DUE`/`AUTOMATION_ASSET_WORN_OUT` to `service_automation`).
- **Exact symbols:** `automationServiceObservation`, `automationAssetConditionAlerts`, `projectAutomationView`, `lowGeneratorReserveAlert`, `noticeEnablingTool`, `buildObservation`.
- **Evidence class:** source-verified.

## Note

`lat.md/providers.md:100` says `AUTOMATION_ASSET_WORN_OUT` maps to `buy_automation`; current source maps it to `service_automation` (EC-F5).

## Post-remediation note (2026-12-30)

EC-F5 is fixed: `lat.md/providers.md:100` now maps both condition codes to
`service_automation` (and `AUTOMATION_RULE_ADVISORY` to `set_automation`), and
the stale test expectation was updated. EC-F2 is implemented: advisory notices
carry a structured `enablingTool`. Verified by
`tests/unit/engine/egg-collector-readiness.test.ts` and
`tests/unit/midfixes-cross-schema.test.ts`.

