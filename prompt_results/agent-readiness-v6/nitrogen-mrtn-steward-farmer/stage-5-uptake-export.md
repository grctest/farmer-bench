# Stage 5 — Uptake and export

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Beta-shaped demand through createAgronomySystem and applyCropNutrientUptake, quality/protein response, harvest_field (*) and settleCropNutrientsAtHarvest; export capped by available pools, legume fixation and losses reconciled, persisted truth reaches observations and sale quality.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#harvest_field — field_work, '*'` | one registered harvest entry | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#harvest_field` | fieldId/machineId/operatorId keys admitted | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | harvest_field requires fieldId | source-verified |
| Handler | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | harvest work order creation | source-verified |
| Engine mutation | `src/farmbench/engine/nutrient-demand.ts#cumulativeBetaUptake / #betaUptakePeak; src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | demand shape and uptake applied | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/agronomy.ts#createAgronomySystem` | Night uptake and fixation pass | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-completion.ts#settleCropNutrientsAtHarvest` | harvest export capped by available pools | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | pool balances and quality surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | persisted grade/value consumed at sale | source-verified |

## Positive path

Uptake shapes and cumulative beta demand have live agronomy/completion callers; harvest settlement caps export at the pool and writes quality into the graded lot used by sale pricing.

## Negative / guard path

No runtime proof of mass balance across a season; source shows a single settlement path rather than duplicated credits.

## Exact citations

- `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`
- `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`
- `src/farmbench/engine/crop-completion.ts#settleCropNutrientsAtHarvest`
- `src/farmbench/engine/soil.ts#nutrientMassBalance`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
