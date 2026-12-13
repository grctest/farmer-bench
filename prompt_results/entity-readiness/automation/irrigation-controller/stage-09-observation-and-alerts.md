# Stage 9 - Observation and alerts

**Verdict: Partially functional.** Status and alerts are live; last execution is only in `get_power_status` (IC-L2).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| `get_automation_status` | Pass | source-verified | `tools/registry/operations.ts:779-829` |
| `get_power_status` | Pass | source-verified | `operations.ts:877-943` (`lastNightExecutions` 929-930) |
| Observation alerts | Pass | source-verified | `observe-views.ts:4429` (condition), `4385` (reserve), `2242` (paused) |
| Next tool | Pass | source-verified | per-asset `enablingTool` (`operations.ts:804-805`); alert tool (`automation-assets.ts:814,823`); order activation hint (`automation.ts:671-682`) |
| Last execution in automation status | **Fail** | source-verified | only `get_power_status` reads `lastAutomationNight` |
| Test-only caller suspicion | **Refuted** | source-verified | live callers at `operations.ts:818-819,918`, `observe-views.ts:4429,4385` |

## Defect

**IC-L2 (Low).** Publish `lastAutomationNight` in `get_automation_status`. Positive regression: an advisory/power-blocked Night shows its reason. Negative: a successful Night shows `applied:true` with a wear delta.
