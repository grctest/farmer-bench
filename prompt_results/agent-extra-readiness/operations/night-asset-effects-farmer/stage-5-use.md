# Stage 5 - Use

Does `useAutomationAsset` record use and charge wear once per night?

## Evidence matrix

| Dimension | Result |
|---|---|
| Tool/schema | Internal engine function. |
| Registration/availability | `src/farmbench/engine/automation-assets.ts:246-269`. |
| Handler | Finds the asset; refuses missing or `conditionPct <= 0`; returns a new asset list with `conditionPct - 1`. |
| Engine mutation | Decrements condition by one. |
| Scheduler/Night caller | Called only from `executeAutomationAsset` (`src/farmbench/engine/automation.ts:214-217`), which is called once per asset per Night by the `wornAssets` guard. |
| Persisted state/invariants | Condition is clamped implicitly by the `<= 0` refusal; it cannot go negative through this path. |
| Observation/alert | Condition and service-due alerts. |
| Ledger/NAV | No direct posting; maintenance is a separate charge. |
| Source symbol | `src/farmbench/engine/automation-assets.ts#useAutomationAsset`; `src/farmbench/engine/automation.ts#executeAutomationAsset`. |
| Evidence class | source-verified. |

## Trace

Use is charged at most once per asset per Night: the rules loop adds an asset to `wornAssets` after executing it, later rules on the same asset report `asset_already_executed_tonight`, and the assets loop skips anything already worn (`src/farmbench/engine/automation.ts:721-732`, `747-776`). `executeAutomationAsset` charges wear only when the effect did real work; an idle-but-serviced asset keeps its condition, which matches the documented "each executed night wears the asset".

This stage is functional.
