# Stage 9 — Observation and alerts

**Stage result: Functional with one medium gap (source-verified).** `get_automation_status`, `get_power_status`, `buildObservation` and the condition alerts disclose condition, load, rule, service due and (through two of those paths) last execution. The prompt's suspicion that `automationServiceObservation` / `automationAssetConditionAlerts` / `lowGeneratorReserveAlert` are test-only is **refuted**: all three have live tool/observation callers.

## Evidence matrix

| Check | Evidence class | Source | Result |
|---|---|---|---|
| `get_automation_status` exposes assets, condition, service due, alerts, rules, load, backup and labour | source-verified | `operations.ts:940-990` | Pass |
| `get_automation_status` exposes last Night execution | source-verified | no `lastAutomationNight` in payload; only `get_power_status` (`operations.ts:1098`) and observation | **Fail — IC-05** |
| `get_power_status` exposes grid state, generator, fuel, low-reserve alert, power available, last executions | source-verified | `operations.ts:1045-1110` | Pass |
| `buildObservation` embeds `observation.infrastructure.automation` | source-verified | `observe.ts:6488`; `observe-views.ts:3976-4200` (`projectAutomationView`, `projectInfrastructureView`) | Pass |
| Condition/service alerts in `buildObservation` | source-verified | `observe-views.ts:7643` (`automationAssetConditionAlerts`), `observe-alerts.ts:5566-5577` enabling-tool map | Pass |
| `automationServiceObservation` has live callers | source-verified | `operations.ts:980`; `observe-views.ts:3867`; `automation-assets.ts:849` | **Refutes test-only claim** |
| `automationAssetConditionAlerts` has live callers | source-verified | `operations.ts:981`; `observe-views.ts:7643` | **Refutes test-only claim** |
| `lowGeneratorReserveAlert` has live callers | source-verified | `operations.ts:1086`; `observe-views.ts:7598` | **Refutes test-only claim** |
| `projectAutomationView` shows per-asset `lastRun`, `powered`, `ruleBound`, `enablingTool` | source-verified | `observe-views.ts:3866-3970` | Pass |
| Enabling tool on worn-out alert is `service_automation` | source-verified | `automation-assets.ts:844-871`; `observe-alerts.ts:5576-5577` | Pass (A-F2 resolved) |
| Doc mapping in `lat.md/providers.md` agrees with code | source-verified | `lat.md/providers.md:100` says `buy_automation`; code says `service_automation` | **Doc drift — IC-08** |
| `pausedAutomationAssetsForState` visible in observation | source-verified | `observe-views.ts:3988,4187-4190` | Pass |

## Trace

- **Status tool:** `get_automation_status` (`operations.ts:940-990`) reads `state.extendedSystems.automationAssets.assets` and `state.automation.rules`, returning per-asset `{ ...asset, wornOut, serviceDue, enablingTool }`, `profiles`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`, `labour`, `service`, `conditionAlerts` and `security` (camera note). It does not include `lastAutomationNight`.
- **Observation:** `buildObservation` renders `infrastructure.automation = projectAutomationView(state)` (`observe-views.ts:3866-3970`). Each asset row includes `conditionPct`, `serviceDue`, `wornOut`, `serviceCostCents`, `serviceDueDay`, `powerKw`, `powered`, `ruleKind`, `ruleBound`, `linkedId`, labour and `lastRun` matched by `asset:<id>` or bound rule ids. `lastNight` carries the execution rows. `automationAssetConditionAlerts` is merged into the alert fan-in (`observe-views.ts:7643`) and `lowGeneratorReserveAlert` at `7598`.
- **Power tool:** `get_power_status` (`operations.ts:1045-1110`) exposes `power`, `available`, generator kW/fuel, `installedSwitchConditionPct`, `lowReserveAlert` (with `refuel_generator`), export quote, outage hazard and `lastNightExecutions`.
- **Alerts:** `observe-alerts.ts:5566-5577` maps `AUTOMATION_SERVICE_DUE` and `AUTOMATION_ASSET_WORN_OUT` to `service_automation`; `noticeEnablingTool` validates the name against the live registry (`observe-alerts.ts:5918-5925`).

## Findings

- **IC-05 (Medium):** `get_automation_status` omits last execution; agents that inspect only the dedicated tool cannot verify whether the Night effect ran or why it was skipped. `get_power_status` and `observation.infrastructure.automation.lastNight` do publish it.
- **IC-08 (Low):** documentation drift in `lat.md/providers.md` (says `buy_automation` for the worn-out code).
- **Refuted suspicion:** all three named helpers (`automationServiceObservation`, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert`) have live non-test callers in this tree.

## Regression scenarios

- **Positive:** a Night with the controller bound and powered makes `observation.infrastructure.automation.assets[0].lastRun` and `lastNight.executions` report `applied: true`; a `get_power_status` call shows the same execution rows; a controller at 8% condition produces an `AUTOMATION_SERVICE_DUE` alert with `enablingTool: 'service_automation'`.
- **Negative:** with the rule unbound, `projectAutomationView` shows `ruleBound: false` and `lastRun: null`/`no_enabled_rule`; a 0% asset produces `AUTOMATION_ASSET_WORN_OUT` rather than `AUTOMATION_SERVICE_DUE`.
