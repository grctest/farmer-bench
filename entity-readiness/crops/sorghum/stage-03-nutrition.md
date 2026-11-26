# Stage 3 — Nutrition: good and bad (`sorghum`)

Gate result: **Partially functional**. N/P/K uptake, harvest export and denitrification are live and bounded, but the advertised 100 lb/ac recommendation is not the crop's live demand basis and there is no sorghum-specific recommendation or uptake shape.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| `fertilizerNutrientApplication` converts product rate to N/P/K | `src/farmbench/engine/fertilizer.ts:32` | source-verified | Executed, Effective |
| Beta uptake curves and `cumulativeBetaUptake`/`betaUptakePeak` | `src/farmbench/engine/nutrient-demand.ts:331,336,475,541` | source-verified | Effective |
| Sorghum uptake shape aliases corn (`SHARED_CORN_SHAPES`) | `nutrient-demand.ts:75` | source-verified | Effective |
| Sorghum demand baseline 145 kg N/ha ≈ 129 lb/ac, target 120 bu/ac, P 60 / K 132 kg/ha | `nutrient-demand.ts:170-176`; per-unit 0.8 lb N/bu `:274-278` | source-verified | Effective |
| `applyCropNutrientUptake` draws nutrients per tick; `settleCropNutrientsAtHarvest` debits at harvest | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest`; callers `agronomy.ts:754`, `crop-completion.ts:873` | source-verified | Executed, Effective |
| `nitrogenStressFactor` / soil `nitrogenStress` bound 0..1 | `src/farmbench/engine/yield.ts:97-104`, `soil.ts:741-744` | source-verified | Effective |
| Export capped by available soil pool (no overdraw) | `soil.ts#applyNutrientFlux:697-738`; CHANGELOG committed-artifact | source-verified | Settled |
| Fall N / wet-ground loss: `dailyDenitrificationLossKgHa`, `wetSpringRetention`, `nitrateCreditDecay`, `nutrientMassBalance` | `soil.ts:841,899`, `src/farmbench/engine/nutrient-timing.ts` | source-verified | Effective |
| Catalog `nitrogen_reference_lb_ac: 100` (sorghum) is consumed **only** by economics cost estimation, not by any live recommendation | `sorghum.json:103`; `src/farmbench/catalog/economics.ts:127-135` | source-verified | Effective |
| MRTN recommendation is corn-only and applied only for corn-on-corn; no sorghum path | `src/farmbench/engine/nutrient-recommendations.ts:70,384-402,479`; `src/farmbench/tools/registry-work-orders.ts:628-642` | source-verified | Reachable, Effective |

## Full trace

1. **Public tool/action + schema.** `apply_fertilizer`/`fertilise_field` work-order creation (`src/farmbench/tools/registry-work-orders.ts` fertilizer builder) accepts `productId`, `rateValue`, `acres`, optional `zoneId`/`zones[]`, `growthStageAtApplication`, `mixingPadContained`, `nearWellhead`, `finalPlantingOverride`. `get_field_status` reads N/P/K and pH (`observability.ts:260-264`). No tool asserts a sorghum N recommendation; the only engine recommendation call is gated on `currentCropId === 'corn'|'corn_early'` and `lastCropId === 'corn'` (`registry-work-orders.ts:628-637`).
2. **Registration/availability.** Single registration for fertilizer/soil-amendment tools (grep one file each). Work orders are phase-gated and capacity-bound (`availableToolsForState`, `registry.ts:498-517`; `scheduler/capacity.ts#capacityResourcesForState`).
3. **Handler.** The fertilizer work-order handler validates rate/acres and stage cutoffs (`registry-work-orders.ts:644-684`), checks refuge, slippage/spill (`mixingPadSpillOutcome`), and splits N-staging notes (`:610-619`). Completion applies `fertilizerNutrientApplication` → `applyNutrients`.
4. **Engine mutation.** `applyCropNutrientUptake(amendedSoil, stand, cropGdd)` per tick (`agronomy.ts:754`) and `settleCropNutrientsAtHarvest` at harvest (`crop-completion.ts:873`); `applyNutrientFlux` prevents overdraw and splits nitrate/ammonium (`soil.ts:697-738`).
5. **Scheduler/Night caller.** Fertilizer work orders bind/queue through the scheduler (`systems.ts:166`); fall/winter N retention and denitrification advance on the soil nightly pass (`soil.ts#updateSoilWithFlux`, `dailyDenitrificationLossKgHa`).
6. **Persisted state + invariants.** `FieldState.soil.nitrogenKgHa/nitrateNitrogenKgHa/ammoniumNitrogenKgHa/phosphorusKgHa/potassiumKgHa`; `assertStateInvariants` (`invariants.ts:89`) plus `assertNoCatalogReferences` at commit boundaries.
7. **Observation/alert.** `get_field_status` exposes pools and `limeStatus`; `splitNStagingNotes` returns warnings; `get_amendment_status` for slow-release credits.
8. **Ledger/NAV settlement.** Fertilizer/lime purchases post via `postLedgerEntry` (`ledger.ts:132`); soil N/P/K feed the environmental-quality NAV adjustment and harvested-nutrient export is capped by the pool.
9. **Exact symbols.** `fertilizer.ts#fertilizerNutrientApplication`, `nutrient-demand.ts#cumulativeBetaUptake`, `#betaUptakePeak`, `#cropUptakeShapes`, `#cropUptakeBaseline`, `crop-nutrients.ts#applyCropNutrientUptake`, `#settleCropNutrientsAtHarvest`, `soil.ts#dailyDenitrificationLossKgHa`, `#nutrientMassBalance`, `#applyNutrientFlux`, `nutrient-recommendations.ts#cornNitrogenRecommendation` — source-verified.

## Gate assessment

- **Exposed:** pass.
- **Reachable:** partial — an agent can buy and apply N, but no sorghum recommendation is offered; the 100 lb/ac catalog figure reaches only cost estimation.
- **Executed:** pass for application/uptake/export.
- **Effective:** partial — N/P/K move, but the demand basis (145 kg N/ha, corn-shaped uptake) does not match the published 100 lb/ac / flatter-yield story; dryland over-application is therefore not priced against a sorghum-specific response.
- **Observable/recoverable:** partial — pools and warnings visible; no sorghum sufficiency rating.
- **Settled/durable:** pass — pools and export are capped and survive the tick.
- **Repeatable/economical:** technically pass; profitability not verifiable.

Stage verdict: **Partially functional** — biology is live, recommendation layer is corn-only. Finding F-09.
