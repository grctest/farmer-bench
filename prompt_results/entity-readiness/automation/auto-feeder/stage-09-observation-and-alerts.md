# Stage 9 - Observation and alerts

**Verdict: Partially functional.** Status, alerts and load are published from live paths; last execution is only visible in a different tool (AF-L2).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| `get_automation_status` | Pass | source-verified | `src/farmbench/tools/registry/operations.ts:779-829`: rules, rule assets, effects, exchange, per-asset condition/worn/service/enabling tool, profiles, load, backup, labour, service observation, condition alerts, security |
| `get_power_status` | Pass | source-verified | operations.ts:877-943: power state, available, generator, switch condition, low reserve, export quote, `lastNightExecutions` (929-930) |
| `buildObservation` condition alerts | Pass | source-verified | `src/farmbench/engine/observe-views.ts:4429` merges `automationAssetConditionAlerts`; `4385` adds the generator reserve alert |
| Paused assets | Pass | source-verified | `src/farmbench/engine/observe-views.ts:2242` -> `pausedAutomationAssetsForState` (`automation-assets.ts:316-330`) |
| Camera security block | Pass | source-verified | `src/farmbench/engine/observe.ts:209-227` publishes camera count, worn count, coverage lost and `service_automation` |
| "Test-only callers" suspicion | **Refuted** | source-verified | `automationServiceObservation` and `automationAssetConditionAlerts` are called at operations.ts:818-819 and observe-views.ts:4429; `lowGeneratorReserveAlert` at operations.ts:918 and observe-views.ts:4385 |
| Last execution in status | **Fail** | source-verified | `lastAutomationNight` is only read by `get_power_status` (operations.ts:929-930); `get_automation_status` does not publish it |
| Next tool disclosed | Pass | source-verified | per-asset `enablingTool` (operations.ts:804-805); alert `enablingTool` (`automation-assets.ts:814,823`); reserve alert `refuel_generator` (power-system.ts:834) |

## Defect

**AF-L2 (Low).** Add `lastNightExecutions: state.extendedSystems?.lastAutomationNight ?? null` (or the feeder's last execution row) to `get_automation_status` so the agent can confirm from one tool whether the feeder actually ran, whether it was advisory, and why. Positive regression: an advisory Night shows `applied:false, reason:no_execution_seam` in the status tool. Negative: a successful Night shows `applied:true` and a wear delta.
