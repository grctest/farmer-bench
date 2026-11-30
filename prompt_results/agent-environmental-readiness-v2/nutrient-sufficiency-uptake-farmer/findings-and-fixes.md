# Findings and fixes — nutrient-sufficiency uptake farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: nutrient uptake physiology, not MRTN rate math.

## Current findings

### F1 — Medium-High [S][A] Profit lens is a starting-pool sensitivity, not a physiology proof
`lensCounterfactuals['nutrient-sufficiency-uptake-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:741-746`) is `soilLens('soil.N/P/K', FERTILE, DEPLETED, ['sufficient','deficient'])` — identical in hash/delta to the dryland and wind-drift soil lenses; the published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. The persona edge (timing uptake against thermal time) is not priced. **Fix:** dedicated stage-timed-driver counterfactual comparing sufficiency-driven applications with a blanket rate at equal spend, plus a profitable seed. **Positive regression:** stage-timed arm NAV > blanket-rate arm NAV at equal nutrient spend. **Negative regression:** equal-timing arms differing only in starting pools reproduce the old shared delta (proxy remains).

If no other finding remains after this one, this is the sole open gap: uptake profile, conversion, beta demand and Liebig/pH gates are all live and consistent.

## Resolved since the prior audit

- **Former N-01 — retention stored but dropped at completion:** RESOLVED. `crop-operations.ts:261-276` calls `nitrogenRetentionForApplication(persistedRetentionFactor)` and passes it as the fourth argument to `fertilizerNutrientApplication` (`:271-276`). [S]
- **Former N-02 — OM mineralization free credit:** RESOLVED. The `max(0, OM−3)×0.125` credit with no pool debit no longer appears in `crop-nutrients.ts`; N mineralization runs through `updateSoilWithFlux`. [S]
- **Former N-04 — conflicting sufficiency strings:** RESOLVED. `observability.ts:2401` now derives sufficiency via `sufficiencyBand(nutrientQuality, phQuality)` (`:2473,2477`), replacing the fixed 12/90 kg/ha strings. [S]
- **Old H-1/M-2/M-3 — uptake hidden, pH live only, no physiology proof:** RESOLVED — `nutrientUptakeProfile` (`nutrient-demand.ts:712-762`) with `phQuality` is published by `get_nutrient_status`, and a paired counterfactual exists (its weakness retained as F1). [S][A]

## Verified working (not findings)

`fertilizerNutrientApplication` (`fertilizer.ts:32-67`) converts products to elemental N/P/K and is applied via `applyNutrients` (`soil.ts:637`); `cropUptakeShapes`/`cumulativeBetaUptake` (`nutrient-demand.ts:407,617`) feed `applyCropNutrientUptake` (`crop-nutrients.ts:187-280`); Liebig min × `phQualityFactor` gates `biologicalYield` (`yield.ts:28-33`); `nitrogenStressFactor` is the single N-sufficiency writer; harvest export debits pools (`crop-completion.ts`). No runtime probe or artifact regeneration.
