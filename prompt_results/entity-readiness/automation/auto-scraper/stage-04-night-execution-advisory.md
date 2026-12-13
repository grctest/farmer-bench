# Stage 4 - Night execution and the advisory trap

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Scheduler runs at Night | Pass | source-verified | `src/farmbench/engine/scheduler/index.ts:2236-2245` |
| Default seed | Pass | source-verified | `src/farmbench/engine/automation.ts#runNightAutomations` (498-503) |
| Asset required | Pass | source-verified | `assetForRule` excludes worn assets (`automation-assets.ts:349-358`); undefined -> advisory |
| Advisory no production change | Pass | source-verified | only a notice is appended, `applied:false` (automation.ts:694-711) |
| Power gate | Pass | source-verified | `power_unavailable` + notice (713-728) |
| Real effect executed | Pass | source-verified | `executeAutomationAsset` (188-222) -> `applyAutomationEffect` (801-847) -> `autoScraping` (339-366) |
| Once per asset per Night | Pass | source-verified | `wornAssets` (514, 730-741, 754-792) |
| Unbound asset idle | Pass | source-verified | `no_enabled_rule` (758-765) |
