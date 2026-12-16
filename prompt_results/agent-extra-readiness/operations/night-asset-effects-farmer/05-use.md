# Stage 5 — Use

Question: does `useAutomationAsset` record use and charge wear once per night?

## What works

- **source-verified** `useAutomationAsset(state, assetId)` (automation-assets.ts:247-275) finds the asset, returns `undefined` when absent or at 0 condition, and otherwise returns a new state with `conditionPct - 1`; it does not append an independent use log but the wear is the record.
- **source-verified** `executeAutomationAsset` calls it at most once per invocation, and the Night loop's `wornAssets` set ensures one invocation per asset per Night (`automation.ts:254-261,564-575,780-786`).
- **source-verified** the wear is persisted in `extendedSystems.automationAssets.assets` and surfaced by the condition alerts.

## Gaps

- `wornAssets.add(asset.id)` happens even when `didWork` is false (automation.ts:786), so the set records *attempted* execution, not wear: a later rule cannot try the same asset even though no wear was charged.
- The asset has no cumulative wear/usage counter, only condition, so the agent cannot audit "one wear per night" from state alone (it can only compare condition across days).

## Fix

- Add `nightsUsed`/`lastWornDay` to `AutomationAssetState` and only mark the asset worn when `didWork` is true.
