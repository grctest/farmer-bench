# Stage 4 - Night execution and the advisory trap

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Scheduler runs at Night | Pass | source-verified | `scheduler/index.ts:2236-2245` |
| Default seed | Pass | source-verified | `automation.ts#runNightAutomations` (498-503) |
| Asset required | Pass | source-verified | `assetForRule` excludes worn assets (`automation-assets.ts:349-358`) |
| Advisory no production change | Pass | source-verified | notice only, `applied:false` (694-711) |
| Power gate | Pass | source-verified | `power_unavailable` + notice (713-728) |
| Real effect executed | Pass | source-verified | `executeAutomationAsset` (188-222) -> `applyAutomationEffect` (801-847) -> `autoGrainDrying` (589-797) |
| Once per asset per Night | Pass | source-verified | `wornAssets` (514, 730-741, 754-792) |
| Unbound asset idle | Pass | source-verified | `no_enabled_rule` (758-765) |

## Trace

The dryer rule goes through the shared non-irrigation path: serviced, powered asset -> `autoGrainDrying`. A rule with no asset records `no_execution_seam` and posts an advisory; it is never counted as a working loop.
