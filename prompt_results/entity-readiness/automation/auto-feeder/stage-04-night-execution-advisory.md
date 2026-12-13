# Stage 4 - Night execution and the advisory trap

**Verdict: Fully functional.** A serviced, powered, rule-bound feeder executes once per Night; an advisory rule is logged as not applied and changes no production state.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Scheduler calls the Night pass | Pass | source-verified | `src/farmbench/engine/scheduler/index.ts:2236-2245` calls `runNightAutomations` only when `completedClock.phase === 'night'` |
| Default seed | Pass | source-verified | `src/farmbench/engine/automation.ts#runNightAutomations` signature default `seed: string = 'farmbench'` (498-503) |
| Asset required to execute | Pass | source-verified | `assetForRule` returns only serviced assets (`automation-assets.ts:349-358`); undefined -> `no_execution_seam` + advisory (automation.ts:694-711) |
| Advisory changes no production state | Pass | source-verified | advisory path only appends a notice; no cash/inventory/herd/ledger mutation (automation.ts:701-711) |
| Advisory not counted as working | Pass | source-verified | `executions.push({applied:false, ...})` (695-700) |
| Power gate | Pass | source-verified | `!powerAvailable(next) || !automationLoadWithinBackup(next)` -> `power_unavailable` + `POWER_UNAVAILABLE` notice naming refuel/buy (713-728) |
| Executes the real effect | Pass | source-verified | `executeAutomationAsset` -> `applyAutomationEffect` (188-222, 739-747) |
| Once per asset per Night | Pass | source-verified | `wornAssets` set is shared by the rule loop and the second asset pass (514, 524-528, 730-741, 754-792) |
| No double run via second pass | Pass | source-verified | the second pass skips `wornAssets` (757) and executes only assets in `boundAssetIdsForRules` (755-766) |
| Unbound asset reports idle | Pass | source-verified | `no_enabled_rule` execution entry (758-765) |

## Trace

Night order: infrastructure -> drainage -> waste inspection -> annual maintenance -> labour upkeep -> enabled rule loop -> second asset pass -> protected structures -> `advancePowerNight` -> `lastAutomationNight` record (automation.ts:507-511, 512-748, 754-792, 806-821). Wear is charged only when the effect did real work (`didWork`, 188-222).

## Note

The advisory trap is confirmed: a standing feeder rule with no serviced asset produces one notice and an `applied:false` log entry, never a fake production claim. The messaging defect is tracked as AF-L1 in stage 3.
