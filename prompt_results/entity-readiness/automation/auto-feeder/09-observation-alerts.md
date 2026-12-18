# Stage 9: Observation and alerts

**Stage verdict: Fully functional** (with two Low findings) — evidence class **source-verified** (no runtime probe was performed).

Condition, service, load, rule binding and alerts are all published. The prompt's suspicion that three helpers have test-only callers is refuted.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_automation_status` (phase `*`) and `get_power_status` (phase `*`) are registered; the observation carries an automation view and alert fan-in. |
| Reachable | PASS | Both tools have no availability predicate; the observation is built every phase. |
| Executed | PASS | Handlers read live state; `projectAutomationView` is called from `projectInfrastructureView` inside `buildObservation`. |
| Effective | PASS | The status reports the persisted condition, service due day/cost, rule binding, load, backup capacity, labour and paused assets. |
| Observable and recoverable | PARTIAL | Every condition/service alert names `service_automation`; generator reserve names `refuel_generator`. Missing: a structured enabling tool on the advisory/power notices, and a last-execution readout in `get_automation_status`. |
| Settled and durable | PASS | Alerts are derived from persisted state each read; nothing is cached across phases. |
| Repeatable and economical | NOT VERIFIED | No season run. |

## Trace

- `src/farmbench/tools/registry/operations.ts#get_automation_status` (884–928): `rules`, `ruleAssets`, `assetEffects`, `exchange`, per-asset `{...asset, wornOut, serviceDue, enablingTool, milkingEffect?}`, `profiles`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `labour`, `service`, `conditionAlerts`, `security`.
- `src/farmbench/tools/registry/operations.ts#get_power_status` (985–1042): `power`, `available`, generator fields, switch conditions, `lowReserveAlert`, export quote, outage hazard, `lastNightExecutions`, standalone surplus, and a standing note.
- `src/farmbench/engine/observe-views.ts#projectAutomationView` (2706–2776): bounded 50-rule slice, `ruleKinds`, per-asset rows with `ruleBound`, `linkedId`, profile hours, `enablingTool` and `lastRun` (only from executions whose `ruleId` is `asset:<id>`), `maxAssets`, `lastNight`.
- `src/farmbench/engine/observe-views.ts#projectInfrastructureView` (2778–2916): includes `automation: projectAutomationView(state)` and the power view with `installedAutomationLoadKw`, `generatorReserveHours`, `pausedAutomation`/`pausedAutomationAssetIds`.
- Alert fan-in: `src/farmbench/engine/observe-views.ts` lines 5035–5086 merge `automationAssetConditionAlerts(state)` and `lowGeneratorReserveAlert(state)` with the rest of the alert set.
- Caller check from the prompt:
  - `automation-assets.ts#automationServiceObservation` is called by `get_automation_status` (operations.ts line 917), `projectAutomationView` (observe-views.ts line 2707) and `automationAssetConditionAlerts` (line 771) — **not test-only**.
  - `automation-assets.ts#automationAssetConditionAlerts` is called by `get_automation_status` (operations.ts line 918) and the alert fan-in (observe-views.ts line 5080) — **not test-only**.
  - `power-system.ts#lowGeneratorReserveAlert` is called by `get_power_status` (operations.ts line 1017) and the alert fan-in (observe-views.ts line 5035) — **not test-only**.

## Entity-specific checks from the prompt

- `get_automation_status`, `get_power_status`, `buildObservation` and the condition/service alerts disclose condition, load, rule, last execution and next tool: condition/load/rule/next tool yes; last execution only from `get_power_status`/the desk view, not `get_automation_status`.
- `serviceDueDay` is optimistic (assumes one wear point per day) and does not account for nights when the asset idles; it is a hint, not a deadline authority.

## Findings

- **AF-L2 (Low)** — `get_automation_status` omits `lastAutomationNight`, and `projectAutomationView`'s per-asset `lastRun` matches only `asset:<id>` rows; an asset that ran through its rule is recorded under the rule id, so its row shows `lastRun: null`.
- **AF-L3 (Low)** — `AUTOMATION_RULE_ADVISORY` and `POWER_UNAVAILABLE` notices have no structured `enablingTool` field, and the fallback `NOTICE_TOOL_BY_CODE.AUTOMATION_ASSET_WORN_OUT` maps to `buy_automation` (observe-alerts.ts lines 4416–4417) although the asset alert and the resolved fix point to `service_automation`.

Back to the [pack index](README.md).
