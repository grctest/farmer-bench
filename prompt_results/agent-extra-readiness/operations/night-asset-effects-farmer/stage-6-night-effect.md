# Stage 6 - Night effect

Does `applyAutomationEffect` apply the effect exactly once per night?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Internal engine function; effects surface through existing farm seams. |
| Registration/availability | `src/farmbench/engine/automation-effects.ts:567-612`. |
| Handler | Switch over nine kinds: feed, eggs, milking, scraping, ventilation, irrigation tuning, grain drying, camera notice, generator notice. |
| Engine mutation | Real mutations for feed/inventory, herd reserves, egg/milk clocks, manure, ventilation, pivot uniformity, dryer inventory + fuel ledger. |
| Scheduler/Night caller | `runNightAutomations` (single production caller, `src/farmbench/engine/scheduler/index.ts:2102`) -> `executeAutomationAsset` -> `applyAutomationEffect`. |
| Persisted state/invariants | Effects write through existing state seams; fixed lot ids make them day-idempotent by design (`src/farmbench/engine/automation-effects.ts:1-7`). |
| Observation/alert | `applyAssetEffect` converts effect notes to bounded notices (`src/farmbench/engine/automation.ts:158-176`). |
| Ledger/NAV | Grain drying posts `utilities`/`cash`; feed draw reduces inventory value. |
| Source symbol | `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`; `src/farmbench/engine/automation.ts#runNightAutomations`. |
| Evidence class | source-verified. |

## Trace

The effect is applied once per asset per Night because `runNightAutomations` is called once from the Night scheduler and `wornAssets` blocks a second execution of the same asset. The one thing that can make the *wrong* effect apply once is the `ruleKind` collision (finding F15-1): `assetForRule` matches on kind, so a rule may execute a different asset kind than the rule name suggests. The effect for that chosen asset still runs exactly once.

This stage is partially functional because of F15-1.
