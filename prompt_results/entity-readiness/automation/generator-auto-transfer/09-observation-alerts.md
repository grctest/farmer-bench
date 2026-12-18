# Stage 9 - Observation and alerts

**Verdict: Partially functional.**

Scenario: seed `gat-audit-2026`, ruleset `realism_v1`, standard opening, 365-day horizon. No runtime probe: callers are verified by source; output shapes are *not re-probed*.

## Trace

| Trace point | Reality | Exact source symbol(s) | Evidence class |
|---|---|---|---|
| Tool/schema | `get_automation_status` (phase `*`) and `get_power_status` (phase `*`), plus the observation's `infrastructure` block and alert fan-in. | `src/farmbench/tools/registry/operations.ts` 875-1044; `src/farmbench/engine/observe-views.ts` 2706-2776, 2898-2916, 5035, 5080-5086 | source-verified |
| Registration/availability predicate | Both tools are single registry entries admitted with no prerequisite. | `registry.ts#TOOL_BY_NAME` (908-917); `operations.ts` 878-883, 976-981 | source-verified |
| Handler | `get_automation_status` publishes assets (condition, `wornOut`, `serviceDue`, `enablingTool`), profiles, load, backup capacity, `loadWithinBackup`, labour, service observation and condition alerts. `get_power_status` publishes power state, availability, switch condition array, low-reserve alert and last Night executions. | `operations.ts` 884-926, 985-1041 | source-verified |
| Engine mutation | None: both are read tools. | `operations.ts` 884, 985 | source-verified |
| Scheduler/Night caller | The underlying data is written by `runNightAutomations`/`advancePowerNight` and read here. | `automation.ts` 857-874 | source-verified |
| Persisted state/invariants | Reads `automationAssets`, `automation.rules`, `power`, `lastAutomationNight`; validates nothing itself. | `operations.ts` 885-917, 1000-1029 | source-verified |
| Observation | `buildObservation` includes the automation desk, power block (with paused automation), condition alerts and generator-reserve alert. | `observe.ts` 4622; `observe-views.ts` 2706-2776, 2898-2916, 5035, 5080-5086 | source-verified |
| Ledger/NAV settlement | None (read-only). | - | source-verified |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `automationServiceObservation` is **not** test-only: it has a status-tool caller and an observation-desk caller. | `operations.ts` 917; `observe-views.ts` 2707, 2729. | source-verified |
| `automationAssetConditionAlerts` is **not** test-only: status tool and alert fan-in. | `operations.ts` 918; `observe-views.ts` 5080. | source-verified |
| `lowGeneratorReserveAlert` is **not** test-only: `get_power_status` and the observation alert fan-in. | `operations.ts` 1017; `observe-views.ts` 5035, 5084-5086. | source-verified |
| `pausedAutomationAssetsForState` and `generatorReserveHoursForState` also have live observation callers. | `observe-views.ts` 2789, 2911. | source-verified |
| The per-asset `lastRun` field in the observation desk can never resolve for rule-driven executions. | `observe-views.ts` 2731-2735, 2751-2755 look up `asset:${assetId}`, while `automation.ts` 794-802 records `ruleId: rule.id`. | source-verified |
| The `GENERATOR_LOW_RESERVE` alert maps to `refuel_generator`, and zero fuel yields a `generator_refuel` deadline. | `observe-alerts.ts` 4468; 955-964. | source-verified |
| The `AUTOMATION_ASSET_WORN_OUT` fallback maps to `buy_automation`, although the alert object carries `service_automation`. | `observe-alerts.ts` 4417; `automation-assets.ts` 778-780. | source-verified |

## Findings

### GAT-11 - Per-asset `lastRun` is always null (Low)

`projectAutomationView` looks up an execution with `ruleId === 'asset:' + assetId`, but rule-driven executions record `ruleId: rule.id`. Since a bound asset that runs is always executed through the rule loop (and is then skipped by the asset loop), the lookup never matches. The desk shows `lastRun: null` for a switch that ran last Night.

- **Fix:** add `assetId` to `AutomationExecution` (or record `asset:<id>` alongside the rule id) and match on it in `projectAutomationView`.
- **Positive regression:** a bound switch that ran reports `lastRun: {applied:false, reason:'asset_executed:generator_auto_transfer:0.1h_hands_required'}` (or `applied:true` on a carried outage).
- **Negative regression:** an unbound asset still reports `null`.

### GAT-08 - Worn-out asset guidance points at purchase instead of service (Medium)

When all switches are worn, `assetForRule` finds nothing and the advisory reads "Buy and service the matching asset with buy_automation to execute it", and the `AUTOMATION_ASSET_WORN_OUT` fallback in `NOTICE_TOOL_BY_CODE` maps to `buy_automation`. The resolving action is `service_automation` (the asset exists at 0%); buying another is refused by the duplicate guard (unless the linkedId bypass is used).

- **Fix:** distinguish "no asset of this kind" (buy_automation) from "worn asset" (service_automation) in `automation.ts`, and change the `AUTOMATION_ASSET_WORN_OUT` mapping in `observe-alerts.ts` to `service_automation`.
- **Positive regression:** a 0% switch produces an advisory naming `service_automation`, and the fallback resolves to `service_automation`.
- **Negative regression:** no installed switch still produces an advisory naming `buy_automation`.

### GAT-07 (summary) - Reserve-hours observation contradicts the reserve alert

Detailed in [07-power-load.md](07-power-load.md): zero load makes the observation say 0 h / 0 nights while the alert says 200 nights remain.
