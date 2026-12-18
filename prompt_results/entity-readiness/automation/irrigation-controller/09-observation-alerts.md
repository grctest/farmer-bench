# Stage 9: Observation and alerts

**Stage verdict: Fully functional** - evidence class **source-verified** unless a row says otherwise.

Reasoning basis: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_automation_status` and `get_power_status` are registered in `operations` at phase `'*'`; the observation tail is rebuilt every round by `buildObservation`. |
| Reachable | PASS | `projectAutomationView` is reached from `src/farmbench/engine/observe-views.ts` (tail assembly, line ~2801), and the alert fan-in includes the automation rows. |
| Executed | PASS | `automationServiceObservation` and `automationAssetConditionAlerts` are called by `get_automation_status` and by the observation tail; `lowGeneratorReserveAlert` by `get_power_status` and the tail. |
| Effective | PASS | The controller's condition, service due state, power kW, rule kind, bound state, linked id, saved/still-required hours, enabling tool and last run are all projected (last run only in the observation view, IC-L2). |
| Observable and recoverable | PASS | Alerts: `AUTOMATION_SERVICE_DUE` (service_automation), `AUTOMATION_ASSET_WORN_OUT` (alert says service_automation), `GENERATOR_LOW_RESERVE` (refuel_generator). The automation rule rows also carry `fieldId`/`assetId`/`triggerPct`/`amount`. |
| Settled and durable | PASS | `extendedSystems.lastAutomationNight` persists the latest executions and is read by the observation and `get_power_status.lastNightExecutions`. |
| Repeatable and economical | N/A | Stage 12. |

## Trace

- `src/farmbench/tools/registry/operations.ts#get_automation_status` returns: `rules`, `ruleAssets: automationRuleAssets()`, `assetEffects: AUTOMATION_ASSET_EFFECTS`, `exchange: AUTOMATION_EXCHANGE_CAPABILITIES`, per-asset `wornOut`/`serviceDue`/`enablingTool` plus the asset fields (id, kind, linkedId, installed date, condition, lastMaintenanceYearIndex), `profiles`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `labour`, `service`, `conditionAlerts`, `security`. It does **not** include `lastAutomationNight` (IC-L2).
- `src/farmbench/engine/observe-views.ts#projectAutomationView` adds per-asset `lastRun` from `lastAutomationNight.executions` (matching `ruleId === 'asset:<id>'`), `ruleBound`, `powerKw`, `ruleKind`, labels and hours, plus `maxAssets` and the bounded rule list (`MAX_AUTOMATION_RULE_ROWS = 50`).
- `src/farmbench/engine/observe-views.ts` alert fan-in: `automationAssetConditionAlerts(state)` mapped to `kind: 'event'`, plus `lowGeneratorReserveAlert(state)`. `mergeAlertsById` deduplicates and `alertPriority` sorts.
- `src/farmbench/engine/observe.ts#WorkOrderObservation.automation` carries `{ loadKw, withinBackup }` per work order, and the work-order gate list turns `withinBackup === false` into the `automation load exceeds backup` requirement.

## Entity-specific checks from the prompt

- `get_automation_status`, `get_power_status`, `buildObservation` and the condition/service alerts disclose condition, load, rule, last execution and next tool: all except last execution on `get_automation_status` (available via observation and `get_power_status`).
- `automationServiceObservation`/`automationAssetConditionAlerts` and `lowGeneratorReserveAlert` appear to have test-only callers: **refuted**. Callers are `operations.ts#get_automation_status` and `observe-views.ts#projectAutomationView`/the observation tail, and `operations.ts#get_power_status`.

## Findings

- **IC-L1** - worn-out asset logs `no_enabled_rule`; `NOTICE_TOOL_BY_CODE.AUTOMATION_ASSET_WORN_OUT` is `buy_automation` while the produced alert says `service_automation`.
- **IC-L2** - `get_automation_status` omits the last execution.
