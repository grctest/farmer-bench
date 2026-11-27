# Findings and fixes — nutrient-sufficiency uptake farmer

Severity-ranked, source-verified findings.

## H-1 (High) — `get_nutrient_status` hides the real sufficiency/uptake profile
**Evidence:** `src/farmbench/tools/registry/observability.ts#get_nutrient_status:2327-2380` publishes crude strings — N defers to a different MRTN tool, P `>=12 ? 'excessive' : 'adequate'`, K `>=90 ? 'excessive' : 'adequate'` (`:2371-2377`). The real model `src/farmbench/engine/nutrient-demand.ts#nutrientUptakeProfile:712-762` has no caller anywhere in `src/`.
**Why blocking:** the agent cannot see `uptakeFraction`, `betaPeakRelativeThermalTime`, `limitingNutrient`, `nutrientQuality` or `phQuality` before yield is capped.
**Fix:** call `nutrientUptakeProfile({cropId, actualUptakeKgHa: stand.soilNutrientUptakeKgHa, gddAccrued, gddTarget, soilPh})` in the tool and return the rows plus `limitingNutrient` and `phQuality`.

## M-1 (Medium-High) — Wet-spring retention not applied to converted N
**Evidence:** `fertilize_field` conversion (`crop-operations.ts:259-263`) passes no `nitrogenRetentionFactor`; `fertilizer.ts:32-37` defaults it to 1, while `nutrient-timing.ts#wetSpringRetention:32-50` is advisory only (see wet-soil N-loss findings, H-1).
**Fix:** pass the state-derived retention factor as the 4th argument.

## M-2 (Medium) — pH sufficiency is only visible in the live product, not the read
**Evidence:** `agronomy.ts:1508-1510` applies `phQualityFactor`, but `get_nutrient_status` returns `soil.ph` without the derived `phQuality` (`observability.ts:2365, 2371-2377`).
**Fix:** include `phQuality: phQualityFactor(soil.ph)` in the tool output (already available in the profile helper).

## M-3 (Medium) — No physiology counterfactual profit proof
**Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 unprofitable; no uptake/sufficiency-aware driver.
**Fix:** publish a fixed-seed plan comparing sufficiency-driven vs blanket fertilization.

## L-1 (Low) — Sufficiency strings reuse runoff thresholds
**Evidence:** `observability.ts:2374-2376` uses 12 and 90 kg/ha, the P/K runoff thresholds (`soil.ts:1240-1242`), as "adequate/excessive" cutoffs — not crop demand.
**Fix:** remove those strings when H-1 lands to avoid two conflicting sufficiency definitions.

## Verified as working
Product conversion is validated and applied (`fertilizer.ts:32-67`, `crop-operations.ts:259-263`, `soil.ts#applyNutrients:636`); beta uptake draws staged demand from real pools (`nutrient-demand.ts:617-680`, `crop-nutrients.ts:232-280`, `agronomy.ts:929-940`); Liebig min × pH gates daily quality (`crop-nutrients.ts:303-319`, `agronomy.ts:1508-1510`); harvest export debits pools (`crop-completion.ts:1687`).
