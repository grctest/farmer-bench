# Stage 5: Interaction with the enterprise

Entity `lime`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| pH reaches quality | `phQualityFactor(cropNutrients.soil.ph)` multiplies the daily nutrient channel in `createAgronomySystem` (`src/farmbench/engine/agronomy.ts:1971-1973`; `src/farmbench/engine/soil.ts:733-744`). | source-verified |
| Quality reaches yield | `dailyQualityProduct` accumulates on the stand and `biologicalYield` applies it (`src/farmbench/engine/phenology.ts:740-752`; `src/farmbench/engine/yield.ts:25-33`). | source-verified |
| Grading drag | Stale lime lowers `soilGradingQualityFactor`, read at harvest settlement (`src/farmbench/engine/crop-completion-harvest.ts:700`). | source-verified |
| Dependent reads | Field status and harvest explain read persisted `field.lime`/pH, not caller labels (`src/farmbench/engine/observe-views.ts:2578-2616`). | source-verified |
| Herd state | No direct herd path from lime; no herd claim is made. | source-verified (N/A) |

## Trace

- Public tool: `apply_lime` (`src/farmbench/tools/registry/field-work.ts:607`).
- Engine mutation: pH and lime record (`src/farmbench/engine/crop-operations.ts:755-799`).
- Scheduler/Night caller: agronomy per-tick pass (`src/farmbench/engine/agronomy.ts:1971-1973`).
- Persisted state/invariants: pH, `field.lime`; `assertStateInvariants`.
- Observation: `limeStatus`, sufficiency band.
- Ledger/NAV: expense at application; standing crop in NAV.

## Findings

None at this stage.

## Stage verdict

**Pass.**
