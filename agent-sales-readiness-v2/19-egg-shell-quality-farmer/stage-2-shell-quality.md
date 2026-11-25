# Stage 2 — Shell quality

This is the working half of the lens. Shell quality is persisted on laying batches and reaches the egg check through one live multiplier; the lever simply requires the poultry cycle to be registered first.

## What works

- `eggShellQualityMultiplier(state)` (`registry-livestock-sales.ts:170-187`) filters `herd.poultryCycle.batches` to `phase === 'laying' && birdCount > 0`, computes a bird-weighted average of `shellQualityPct ?? 96`, and returns `clamp(average/100, 0.5, 1)`. A broken-shell batch (e.g. 60%) yields 0.6; intact (96%+) yields 1.
- Its production caller at `:322` selects it only for `productId === 'eggs'`; `:336-340` combines it with honey/lot grade multipliers, and `:704` multiplies it into `baseRevenueCents`.
- Shell quality is real state: `advanceLayerProgramNight` (`poultry.ts:417-459`) drops shell quality after molt (`:375`) and recovers it (`:459`), and `registerPoultryCycle` seeds 96 (`:132,304`). [[lat.md/livestock#Poultry lifecycle and hatchery]]

## What is broken or missing for an AI agent

- The lever is off until `manage_poultry action=register` creates `poultryCycle`; an unregistered flock returns multiplier 1 and cannot earn the intact-shell premium (F-03).
- `shellQualityPct` is only surfaced through `manage_poultry status` (`tools/registry/poultry.ts:128`), not in the main observation.
- There is no tool that directly *improves* shell quality beyond molt recovery; the agent can only avoid activities that degrade it, so the decision surface is thin.

## How to fix

Publish shell quality in observation with an enabling tool, and add a paid housing/nutrition action that raises shell quality within a bounded band so the agent has an actionable lever.

## Evidence

- `src/farmbench/tools/livestock/registry-livestock-sales.ts:170-187,322,336-340,703`; `engine/poultry.ts:132,304,375,417-459`; `tools/registry/poultry.ts:128`.
- Probe unavailable (F-07). [[lat.md/enterprise-economics#Chains and sale paths]]
