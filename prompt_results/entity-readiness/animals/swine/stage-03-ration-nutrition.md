# Stage 3 — Ration and nutrition (swine, rerun3)

Verified current: four required components, silage-only substitute, omit penalty, heat intake factor and 2.5 kg/day intake math are live. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Four required components | `livestock-ration.ts#SPECIES_RATIONS.swine.required=['cattle-grain','soy-meal','fodder-roots','mineral-mix']`, `substitutes=['silage']` | source-verified | pass |
| Missing-soy/omit penalty | `livestock-ration.ts#evaluateRation` (`:194`, `:271-279`) | source-verified | pass |
| Heat depression | `livestock-ration.ts#heatIntakeFactor` (consumed in `livestock-tick.ts`) | source-verified | pass |
| Intake/gain/FCR arithmetic | `catalog/data/animals/animals.json` (2.5 kg/day), `calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES`, `livestock-growth.ts` curve | source-verified | pass |
| Colostrum | `livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS`, `giveColostrum` | source-verified | pass |
| Feed hazard (DON) | `livestock-health.ts#feedHazardHealthFactor` | source-verified | pass |

## Full trace

- **Tool/action:** `manage_livestock action:feed` with `components`/`rationId`/`inventoryLotId`/`quantityKg`; persists fed composition.
- **Handler → mutation:** `evaluateRation('swine', components)` computes completeness/outputMultiplier from persisted components, not caller labels.
- **Night caller:** `advanceHerdDetail`/`advanceHerdForTick` apply intake × heat × ration multiplier to weight and health.
- **Settlement:** gain and health persisted on the herd; scoring/NAV read the herd.
- **Observation:** ration gaps and feed-hazard notices via `buildObservation`.

## Findings / now-fixed

- No current finding at this stage. Now-fixed: four-part ration is live; `evaluateRation` penalizes omissions and `heatIntakeFactor` depresses intake.
