# Stage 9: Observation and alerts

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_automation_status` and `get_power_status` are provider-visible; `buildObservation` carries the infrastructure/automation view and the alert fan-in. |
| Reachable | PASS | Both reads are phase `*`; the alert builder runs every observation. |
| Executed | PASS | `projectAutomationView` and `automationAssetConditionAlerts` are called from `observe-views.ts`; `lowGeneratorReserveAlert` is called in the alert fan-in and by `get_power_status`. |
| Effective | PASS | Condition, service due, load, rule binding, last run and next tool are disclosed from persisted state. |
| Observable and recoverable | PASS | Alerts name `service_automation`; `POWER_UNAVAILABLE` maps to `get_power_status`; generator reserve names `refuel_generator`. |
| Settled and durable | PASS | Read-only projections; no state mutation. |
| Repeatable and economical | NOT VERIFIED | No run executed. |

## Trace

| Element | Record |
|---|---|
| Tool/schema | `get_automation_status` (order 78, `*`), `get_power_status` (order 80, `*`), `get_observation` (`observe` tool, order 0) which returns `buildObservation`. |
| Registration/availability | `operationsToolEntries` and the observe group in `TOOL_REGISTRY`; all admitted; `get_observation`/status tools have no availability predicate. |
| Handler | `operations.ts` status invokes; `src/farmbench/engine/observe.ts#buildObservation` -> `observe-views.ts` projections. |
| Engine mutation | None. |
| Scheduler/Night caller | Reads the Night-written `lastAutomationNight`, condition and power state. |
| Persisted state/invariants | Reads `automationAssets`, `power`, `automation.rules`, `lastAutomationNight`; validates on persisted reads through the invariant hub (`assertLeverageState`, `assertAdvancedSystemsState`, `assertAutomationAndAnimalSeams`). |
| Observation | `projectAutomationView`: rules, `ruleBound`, per-asset `conditionPct`, `serviceDue`, `wornOut`, `serviceCostCents`, `serviceDueDay`, `powerKw`, `ruleKind`, `linkedId`, hours, `enablingTool`, `lastRun`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `labour`, `maxAssets`, `lastNight`. Alerts: `AUTOMATION_SERVICE_DUE`, `AUTOMATION_ASSET_WORN_OUT`, `GENERATOR_LOW_RESERVE`. |
| Ledger/NAV settlement | None (read-only). |
| Exact source symbol | `src/farmbench/engine/observe-views.ts#projectAutomationView`; `src/farmbench/engine/automation-assets.ts#automationServiceObservation`, `#automationAssetConditionAlerts`; `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert`; `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#NOTICE_TOOL_BY_CODE`. |
| Evidence class | **source-verified**. |

## Entity-specific checks

- **Prompt suspicion refuted.** `automationServiceObservation` and `automationAssetConditionAlerts` are not test-only: they are called by `projectAutomationView` (`observe-views.ts` line 2707) and by the alert fan-in (`automationAssetConditionAlerts(state)` at line 5080), which `buildObservation` returns. `lowGeneratorReserveAlert` is called in the same fan-in (line 5035) and by `get_power_status` (operations.ts line 1017). All three are production-reachable reads.
- The condition alert id is day-scoped (`automation:condition:worn:<year>:<day>:<assetId>`) and carries the exact `service_automation` tool and the pro-rated price, so a repeated Night cannot silently duplicate it under a stable id.
- `get_automation_status` and `projectAutomationView` disagree slightly: the tool has no `lastRun`, `ruleBound` or `maxAssets`, while the observation desk does (EC-F8).
- `noticeEnablingTool` prefers an explicit `enablingTool` on the source, so the condition alerts' `service_automation` wins over the contradictory map entry; the map is only a fallback (EC-F7).

## Findings

- [EC-F8 (Low)](findings-and-fixes.md#ec-f8).
- [EC-F7 (Low)](findings-and-fixes.md#ec-f7).

Back to the [pack index](README.md).
