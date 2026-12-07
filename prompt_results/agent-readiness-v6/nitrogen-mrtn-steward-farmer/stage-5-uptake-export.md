# Stage 5 — Uptake and export

Beta-shaped demand through `createAgronomySystem`, `applyCropNutrientUptake`, quality/protein response, `harvest_field`, `settleCropNutrientsAtHarvest`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `harvest_field` in `fieldWorkToolEntries`; uptake internal |
| Reachable | pass | mature field gate |
| Executed | pass | `cropUptakeShapes` called (`crop-nutrients.ts:201`, `spatial-nutrients-spray-health.ts:323`); `cumulativeBetaUptake`/`betaUptakePeak` (`nutrient-demand.ts:617`, `:683`) |
| Effective | pass | uptake drawn limited by standing crop; harvest export capped by available pool (documented `crops.md:35`) |
| Observable/recoverable | pass | nutrient status reads back pools |
| Settled/durable | pass | `settleCropNutrientsAtHarvest` reconciles pools |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: `harvest_field`.
- Registration/availability: single entry.
- Handler: `createHarvestWorkOrder` → completion.
- Engine mutation: `applyCropNutrientUptake`, `settleCropNutrientsAtHarvest` (`crop-nutrients.ts`).
- Scheduler/Night caller: agronomy per-tick.
- Persisted state/invariants: soil pools, mass balance.
- Observation/alert: `get_nutrient_status`.
- Ledger/NAV: yield quality → sale.
- Source symbols: `applyCropNutrientUptake` `engine/crop-nutrients.ts`; `settleCropNutrientsAtHarvest` same file; `cumulativeBetaUptake` `nutrient-demand.ts:617`.
- Evidence class: source-verified (existence and call sites); the exact mass-balance identity is not runtime-probed.

Verdict: **Partially functional** (source-verified mechanics; export/mass-balance not runtime-proven).
