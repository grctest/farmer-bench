# Stage 9: Observation and alerts

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_automation_status` (order 78, `*`) and `get_power_status` (order 80, `*`) are provider-visible; `buildObservation` carries the automation view and alert tail. |
| Reachable | PASS | Phase `*` and no availability predicate. |
| Executed | PASS | Handlers read persisted state only; no settlement. |
| Effective | PARTIAL | Condition, load, rule binding and next tool are published, but per-asset `lastRun` never joins (F-VC-04) and the status tool has no last-Night log (F-VC-14). |
| Observable and recoverable | PARTIAL | The same gaps; the raw execution log is available through `get_power_status.lastNightExecutions` and the observation's `lastNight`. |
| Settled and durable | PASS | Read-only projections; no state change. |
| Repeatable and economical | NOT VERIFIED | Economics are in stage 12. |

## Trace

| Link | Exact source |
|---|---|
| Status tool | `operations.ts#operationsToolEntries (get_automation_status)` (lines 875-929): `rules`, `ruleAssets`, `assetEffects`, `exchange`, per-asset `wornOut`/`serviceDue`/`enablingTool`, `profiles`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `labour`, `service`, `conditionAlerts`, `security` |
| Power tool | `operations.ts#operationsToolEntries (get_power_status)` (lines 973-1045): `power`, `available`, generator fields, `installedSwitchConditionPct`, `lowReserveAlert`, export quote, `lastNightExecutions`, `enablingTool`, optional standalone surplus |
| Observation view | `observe-views.ts#projectAutomationView` (lines 2706-2776) inside `projectInfrastructureView` -> `buildObservation().infrastructure.automation`: rules (capped at 50), assets with `conditionPct`, `serviceDue`, `wornOut`, `serviceCostCents`, `serviceDueDay`, `powerKw`, `ruleKind`, `ruleBound`, `linkedId`, labour hours, `enablingTool`, `lastRun`, plus `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `labour`, `maxAssets`, `lastNight` |
| Alert tail | `observe-views.ts` alert fan-in includes `automationAssetConditionAlerts(state)` (line 5080) and `lowGeneratorReserveAlert(state)` (lines 5035, 5084-5086) |
| Code -> tool map | `observe-alerts.ts#NOTICE_TOOL_BY_CODE`: `AUTOMATION_SERVICE_DUE -> service_automation` (4416), `AUTOMATION_ASSET_WORN_OUT -> buy_automation` (4417), `POWER_UNAVAILABLE -> get_power_status` (4465) |
| Advisory notice | `automation.ts#runNightAutomations` appends `AUTOMATION_RULE_ADVISORY` with no structured `enablingTool` |
| Persisted state | none mutated by reads |
| Evidence class | source-verified |

## Entity-specific checks

- **"Test-only callers" suspicion: refuted.** `automationServiceObservation` has production callers in `operations.ts#operationsToolEntries (get_automation_status)` (line 917) and `observe-views.ts#projectAutomationView` (line 2707); `automationAssetConditionAlerts` in `operations.ts` (line 918) and `observe-views.ts` (line 5080); `lowGeneratorReserveAlert` in `operations.ts#operationsToolEntries (get_power_status)` (line 1017) and `observe-views.ts` (line 5035). Tests also call them, but they are not test-only.
- **Condition and service.** Disclosed with threshold 10, cost, optimistic due day and `service_automation`.
- **Load.** `totalLoadKw` (4 for one controller), `backupCapacityKw`, `loadWithinBackup`; the observation's power block adds `installedAutomationLoadKw`, `generatorReserveHours`, `pausedAutomation` and ids.
- **Rule.** Per-asset `ruleKind`/`ruleBound`, the rule list, and `ruleAssets` (engine rule-kind -> asset-kind map).
- **Last execution (F-VC-04).** `projectAutomationView` looks up `executions.find(item => item.ruleId === 'asset:' + asset.assetId)`. For non-irrigation rules the Night loop pushes `ruleId: rule.id` (only the irrigation branch pushes `asset:<controller id>`). A rule-driven ventilation asset is marked executed in `wornAssets`, so the second loop skips it and never writes an `asset:<id>` row. Result: `lastRun` is always `null` for the ventilation controller even on a Night it ran and wore. The raw `lastNight.executions` in the same observation still contains the rule-id row, so an agent that cross-reads can see it, but the per-asset row cannot.
- **Next tool.** `enablingTool: service_automation` when due; `null` otherwise. `POWER_UNAVAILABLE` notices map to `get_power_status`. `AUTOMATION_RULE_ADVISORY` has no structured enabling tool and no code-map entry (F-VC-12 covers the worn-out map; this one is mentioned in stage 3/4).
- **Status vs observation (F-VC-14).** `get_automation_status` does not include the `lastNight` log that `get_power_status` and the observation publish; `backupCapacityKw` is raw generator kW without the condition/infrastructure factor or transfer-switch state.

## Findings

- F-VC-04 (Medium): per-asset `lastRun` never joins for non-irrigation assets.
- F-VC-14 (Low): status tool omits last execution and effective backup capacity.
- F-VC-12 (Low): worn-out code map points at `buy_automation`.
- F-VC-15 (Low): the unbound-rule advisory has no structured enabling tool or code mapping.

Back to the [pack index](README.md).
