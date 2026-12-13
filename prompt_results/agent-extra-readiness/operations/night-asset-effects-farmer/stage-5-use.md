# Stage 5 - Use

`src/farmbench/engine/automation-assets.ts#useAutomationAsset` (`automation-assets.ts:249-272`).

## Behaviour

- Returns `undefined` when the asset list or the asset is missing, or `conditionPct <= 0`.
- Otherwise returns a new asset list with exactly `conditionPct - 1` for that asset and the updated state.

## Is wear charged once, not per call?

The only caller is `executeAutomationAsset` (`src/farmbench/engine/automation.ts:188-222`), which calls it exactly once per executed asset and only when `didWork` is true (`:217-220`). `runNightAutomations` records every executed asset id in the per-night `wornAssets` set (`automation.ts:514`, `:524-528`, `:730-741`, `:757-785`) and refuses to execute the same asset twice (`:730-741` rule pass, `:757-785` continuous pass). So one asset gets at most one wear point per Night pass.

## What works

Wear is bounded by the once-per-night set rather than by the number of rules or the number of effect notes; an idle asset keeps its condition (`automation.ts:181-187` comment, verified by the `didWork` guard).

## What is missing

- Wear is a flat -1 for every kind, with no profile wear rate (F4).
- Notice-only effects (security camera when powered, generator standby during an outage) still count as `didWork` and consume a wear point (`automation.ts:207-216`), which is the documented cost of a running asset but worth noting for the agent (F3).
