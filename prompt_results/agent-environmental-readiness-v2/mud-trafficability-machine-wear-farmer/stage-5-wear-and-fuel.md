# Stage 5 — Wear and fuel

Question: does muddy or frozen work add real wear and fuel burn?

## Design intent

`lat.md/machinery-labor.md` states that working wet or frozen soil accelerates wear and fuel use.

## What works (source-verified + runtime-probed)

- `machinery.ts#weatherWearMultiplier` (`:152-175`) applies 2.5 muddy / 1.6 frozen / ×1.5 forced; `#terrainFuelUplift` (`:178-197`) applies 0.15 / 0.05 / +0.1. `applyMachineWear` (`:232`) writes condition/resale via `withRecomputedResale`.
- **Runtime-probed:** muddy wear 2.5 / fuel 0.15; frozen wear 1.6 / fuel 0.05.

## What is broken / missing for an AI agent

- **F-04:** `machineFuelBurnL` (`:1280-1304`) has no weather term; the uplift is applied externally (`machinery-system.ts:333`) and is not returned in the tool result, so the agent cannot see the weather cost it just paid.

## How to fix

Fold `terrainFuelUplift` into a weather-aware fuel helper and publish `appliedFuelUplift`/`appliedWearMultiplier` in work-order results.
