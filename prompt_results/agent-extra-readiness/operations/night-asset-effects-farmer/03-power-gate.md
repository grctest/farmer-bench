# Stage 3 — Power gate

Question: does `powerAvailable` gate the night effect for powered assets only?

## Source-verified chain

`src/farmbench/engine/power-system.ts#powerAvailable:155-164` returns true when the power seam is absent or `gridUp`; otherwise it requires a usable generator whose `generatorKw × generatorInfrastructureFactor` covers `installedAutomationLoadKw(state)`. `installedAutomationLoadKw:144-151` sums `AUTOMATION_POWER_KW` over assets with `conditionPct > 0`.

Live callers in the automation Night path: `src/farmbench/engine/automation.ts:445` (irrigation timer), `:545` (rule-bound non-irrigation assets, with `automationLoadWithinBackup`), `:599` (the rule-bound asset sweep). The same helper gates security cameras (`farm-security.ts:414,443,490,498`), herd work (`herd-work.ts:420,446`), diversified enterprises (`diversified-enterprises.ts:925`) and status (`tools/registry/operations.ts:986,1028`).

`applyAutomationEffect` itself does **not** check power; it is a pure kind dispatcher. Power enforcement lives in `runNightAutomations`, which is the only production caller of `applyAutomationEffect` (`automation.ts:125`) via `executeAutomationAsset`. A direct library call can therefore produce a state change without power, but that path is not exposed through tools or ticks.

## Runtime probe [runtime-probed]

`state.ts`: grid down, generator 0 kW, one camera → executions `power_unavailable` for both rule and asset; no wear charged in that state (the direct `useAutomationAsset` calls in the probe were separate and intentionally double-applied to measure the helper). `state2.ts`: grid up → one execution applied, condition 99.

## What works / what is missing

The gate is live and applies to powered assets before any effect or wear. The limitation is that the **reason** is only in the execution log (`power_unavailable`) while the scheduler turns every execution into an `AUTOMATION_EXECUTED` notice (F3), so the agent can be told "executed" when the asset was refused for power.

## Fix

Filter scheduler notices on `execution.applied` and emit `POWER_UNAVAILABLE` / `asset_already_executed_tonight` as distinct notice codes. Add a test asserting an unpowered asset's condition is unchanged after a Night tick.
