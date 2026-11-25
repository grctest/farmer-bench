# Stage 3 — Beta-shaped uptake over thermal time

**Question:** do stage-shaped demand curves actually draw from the pools? **Verdict: works — this is the strongest part of the scenario.**

## Design intent
`lat.md/nutrient-herd-detail.md#Uptake shapes` says `cropUptakeShapes` returns beta curves fed by `CropUptakeBaseline` to `applyCropNutrientUptake`; `lat.md/crops.md#Nutrients and fertilizer` says demand is spread over thermal time by `cumulativeBetaUptake`.

## What works
- The full chain is live: `applyCropNutrientUptake` (`src/farmbench/engine/crop-nutrients.ts:165-287`) calls `cropUptakeBaseline` + `cropUptakeShapes` (`:173-177`), then `nutrientDemandForGddInterval(total, stand.gddAccrued, stand.gddAccrued + gddIncrement, stand.gddTarget, shape)` (`:204-210`), which internally calls `cumulativeBetaUptake(end) − cumulativeBetaUptake(start)` (`src/farmbench/engine/nutrient-demand.ts:509-536`, `:475-507`).
- Demand is crop- and nutrient-specific with a beta peak (`nutrient-demand.ts:331-341,541-568`); N fixation reduces soil demand for legumes (`crop-nutrients.ts:211-215`; `nutrient-demand.ts:429`).
- Uptake debits real pools via `applyNutrientFlux` with a `soilDebit` capped at the available pool (`crop-nutrients.ts:229-245`); sufficiency is `nutrientSufficiency(uptake + fixation, potential)` (`:234`).
- The function runs every agronomy tick for every planted field (`src/farmbench/engine/agronomy.ts:695-706`); the spatial path calls the same curves (`src/farmbench/engine/spatial-nutrients-spray-health.ts:306-433`). This is genuine wired-and-working, not dead code.

## What is broken / missing for an AI agent
- The uptake curve progress is internal: `gddAccrued`/`gddTarget` are observable (`get_field_status` shows `gddAccrued`), but the *fraction of seasonal demand consumed so far* and the *upcoming peak* are not surfaced, so the agent cannot time a split application to the beta peak using the tool surface alone.
- `cumulativeBetaUptake` itself is only called through `nutrientDemandForGddInterval` (no direct tool), which is fine functionally; the gap is perception, not mechanics.

## How to fix
1. Persist per-nutrient `uptakeToDateKgHa`/`potentialToDateKgHa` and expose a `demandPeakGdd` (from `betaUptakePeak`) in `FieldObservation`/`get_nutrient_status` so the agent can schedule fertilizer before the uptake peak.
2. Add a seeded test asserting a mid-season tick draws more N from a corn pool than an early tick under equal GDD increments.
