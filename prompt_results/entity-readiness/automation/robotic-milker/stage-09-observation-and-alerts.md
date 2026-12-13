# Stage 9 - Observation and alerts

**Verdict: Partially functional.** Status, alerts and load are live; last execution is only in `get_power_status` (RM-L7).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| `get_automation_status` | Pass | source-verified | `operations.ts:779-829`, including the milker note (806-810) |
| `get_power_status` | Pass | source-verified | `operations.ts:877-943`, `lastNightExecutions` (929-930) |
| Observation alerts | Pass | source-verified | `src/farmbench/engine/observe-views.ts:4429` (condition), `4385` (generator reserve); paused assets at `2242` |
| Next tool | Pass | source-verified | asset `enablingTool` (`operations.ts:804-805`); alerts `service_automation` (`automation-assets.ts:814,823`) |
| Last execution in the automation status | **Fail** | source-verified | only `get_power_status` reads `lastAutomationNight` (operations.ts:929-930) |
| Test-only caller suspicion | **Refuted** | source-verified | live callers at operations.ts:818-819,918 and observe-views.ts:4429,4385 |

## Defect

**RM-L7 (Low).** Publish `lastAutomationNight` (or the milker's execution row) from `get_automation_status` so one call shows whether the milker ran, was advisory, or was power-blocked. Positive regression: advisory Night shows `applied:false, reason:no_execution_seam`. Negative: successful Night shows `applied:true` with a wear delta.
