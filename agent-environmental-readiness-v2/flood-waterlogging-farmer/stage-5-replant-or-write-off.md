# Stage 5 — Replant or write-off

**Question:** do drowned stands trigger a real replant or abandonment settlement? **Verdict: partly wired; the drown trigger is unreachable in a normal year.**

## Design intent
`lat.md/crops.md#Planting timing and weather losses` records replant triggers, heavy-rain crusting and stand loss; `lat.md/crops.md#Crop development` says dead stands stop accruing and value ~0. `lat.md/tool-catalog.md#Info, compliance, and systems` lists `get_replant_advice` as a decision-support read.

## What works
- Drowned stands are settled as `failed` with `deathCause: 'drown'`, `cumulativeQuality ≤ 0.02`, and stop accruing (`src/farmbench/engine/agronomy.ts:1060-1072,1126-1136`).
- The replant gate was widened from `stage === 'failed'` to `failed || replantRecommended === true` (`src/farmbench/engine/crop-completion.ts:445-455`), so a thin-but-live stand can be replanted.
- `replantRecommended` is computed from crusting/emerged population in `cropWeatherStress` and persisted on the stand (`src/farmbench/engine/agronomy.ts:848-855,1169`); an alert names `get_replant_advice` (`src/farmbench/engine/observe-alerts.ts:810-825`).
- `get_replant_advice` is registered with expressible args (`fieldId`, `cropId`, `plantingDay`) and returns state-derived economics plus the exact `plant_field {replant:true}` args (`src/farmbench/tools/registry/observability.ts:1261-1316`; schema in `input-schema-fallbacks.json`).

## What is broken for an AI agent
- **No drown event in a fixed-seed year.** The drown gate is `(wfps >= 0.99 || floodActive) && stage in {emergence, vegetative}` (`agronomy.ts:1067-1070`). Probe: seed-1 WFPS peaks 0.348, and flood events never trigger (stage 2/4). Both branches are unreachable, so no stand ever drowns and the replant/write-off decision never arises.
- **`pump`/drainage cannot save or reveal a drowning stand** because no pond or excess-water state exists (stages 2–3).
- Crusting-based `replantRecommended` exists but depends on the 48 h rain accumulator; with max 48 h ≈ 16.4 mm on seed 1 the heavy-rain crust thresholds are unlikely to bind (`src/farmbench/engine/timing-curves.ts` replant curves; `src/farmbench/engine/crop-zones.ts#cropWeatherStress`).

## How to fix
1. Make the drown gate reachable with a published, state-derived rule: e.g. `pondDepthMm ≥ X` for ≥ N consecutive nights or WFPS ≥ 0.99 from a multi-day rain accumulator, with `floodActive` as an accelerant via `eventMagnitude('flood', severity)`.
2. Add a seeded test: force a 5-day heavy-rain/flood window on an emerged corn stand → `stage:'failed', killCause:'drown'` → `get_replant_advice` → `plant_field {replant:true}` produces a fresh stand and a settled replant cost.
3. Scale `replantRecommended` from real emerged/target population and surface `emergedPlantsPerAcre`, `targetPlantsPerAcre` and the limiting cause in `get_field_status` so the write-off choice is explainable.
