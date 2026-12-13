# Stage 1 - Orientation: shell quality, housing tier and egg sale terms before marketing

## What the loop needs

Before selling eggs the agent should see: flock shell quality, housing kind (range vs confinement), the egg grade on each stored lot, and the multipliers the check will use (shell, housing premium, welfare, certification).

## Source trace

- Observation: `src/farmbench/engine/observe-views.ts:3438-3440` publishes batch `shellQualityPct`; herd views publish housing/facility info (`observe-views.ts:3511-3518`, `4146-4176`); saleable lots publish grade and the spot quote (lines 860-951).
- `manage_poultry` status (`src/farmbench/tools/registry/poultry.ts:264`) publishes batch `shellQualityPct`.
- Sale terms are computed only inside `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`): `eggShellQualityMultiplier` (line 662), `eggHousingPremiumMultiplier` (747-750), `settlementStageMultiplier` (1238-1242), and the result echoes `eggShellQualityMultiplier` (1590).
- Alerts: `src/farmbench/engine/poultry.ts:977-981` raises a notice when shell quality < 80 ("eggs grade below top price").

## What works

Shell quality and housing are visible, and the <80% alert names the consequence before the sale.

## What is broken or missing

The agent cannot see the actual egg sale multipliers (shell stage, housing premium) or a projected egg check before selling; it only learns them from the result (F-19-03).

## Fix

Publish `expectedEggMultipliers {shell, housing, welfare, certification, net}` on the egg sale opportunity in observation, computed from the same helpers the handler uses.
