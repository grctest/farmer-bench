# Stage 4 - Night execution and the advisory trap

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Scheduler runs it at Night | Pass | source-verified | `src/farmbench/engine/scheduler/index.ts:2236-2245` |
| Default seed | Pass | source-verified | `runNightAutomations` default `'farmbench'` (`src/farmbench/engine/automation.ts:498-503`) |
| Asset required | Pass | source-verified | `assetForRule` excludes worn-out assets (`automation-assets.ts:349-358`); undefined -> advisory |
| Advisory changes no production state | Pass | source-verified | notice only, `applied:false` (automation.ts:694-711) |
| Power gate | Pass | source-verified | `power_unavailable` + notice (713-728) |
| Executes the real milker effect | Pass | source-verified | `executeAutomationAsset` (188-222) -> `applyAutomationEffect` (801-847) -> `autoMilking` (297-336) |
| Once per asset per Night | Pass | source-verified | `wornAssets` (514, 730-741, 754-792) |
| Unbound asset idle | Pass | source-verified | `no_enabled_rule` (758-765) |

## Trace

The milker rule takes the non-irrigation path: it resolves the asset by rule kind, checks power, executes the effect, wears the asset once, and appends an execution row (`asset_executed:robotic_milker:1.5h_hands_required`). A standing `set_milking` rule with no asset is logged as advisory, never as a working loop.
