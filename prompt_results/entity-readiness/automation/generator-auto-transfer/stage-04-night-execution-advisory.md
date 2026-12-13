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
| Notice-only effect executed | Pass | source-verified | `applyAutomationEffect` generator branch returns the same state with `AUTOMATION_GENERATOR_READY` (`automation-effects.ts:833-843`)
| Wear only on carried outage | Pass | source-verified | `didWork` counts the ready note only when `carriedOutage` (`automation.ts:204-216`)
| Once per asset per Night | Pass | source-verified | `wornAssets` (514, 730-741, 754-792)
| Unbound asset idle | Pass | source-verified | `no_enabled_rule` (758-765)
