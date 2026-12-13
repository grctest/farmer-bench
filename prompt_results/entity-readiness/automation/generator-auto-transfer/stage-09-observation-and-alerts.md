# Stage 9 - Observation and alerts

**Verdict: Partially functional.** Status and alerts are live; last execution is only in `get_power_status` (GN-L3).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| `get_automation_status` | Pass | source-verified | `tools/registry/operations.ts:779-829`; `get_power_status` 877-943 |
| Switch condition visible | Pass | source-verified | `get_power_status` `installedSwitchConditionPct` (902-916); per-asset condition in `get_automation_status` (800-812) |
| Reserve alert | Pass | source-verified | `lowReserveAlert` (`operations.ts:918`); observation `observe-views.ts:4385` |
| Observation alerts | Pass | source-verified | `observe-views.ts:4429` (condition), `2242` (paused) |
| Next tool | Pass | source-verified | per-asset `enablingTool` (804-805); alert/notice tools (`automation-assets.ts:814,823`; `power-system.ts:834`)
| Last execution in automation status | **Fail** | source-verified | only `get_power_status` reads `lastAutomationNight` (929-930) |
| Test-only caller suspicion | **Refuted** | source-verified | live callers at `operations.ts:818-819,918`, `observe-views.ts:4429,4385` |

## Defect

**GN-L3 (Low).** Publish `lastAutomationNight` in `get_automation_status`. Positive regression: an outage Night shows the switch's standby execution and wear. Negative: a grid-up Night shows no wear.
