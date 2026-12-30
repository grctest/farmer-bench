# Stage 5 — Settlement and profit

Scope: does a fixed-seed 365-day year reward spatial diversification, or is correlation cosmetic?

## Promise from the docs

`lat.md/crops.md` — stress reduces `yieldPotential` through `etDeficitYieldFactor`, harvest settlement turns the stand into a lot, and grid quality reaches scoring via `gridQualityFactorFor`; `lat.md/weather.md` — field weather feeds soil water, drainage and pest outcomes; `README.md` — the score is terminal NAV with a forced-liquidation mark.

## What the code actually does

- Field settlement: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` resolves `weatherForField` per field, then `src/farmbench/engine/soil.ts#updateSoilWithFlux` writes water; crop yield later reads the water/nitrogen state through `etDeficitYieldFactor` (`yield.ts`) and the cumulative daily quality product.
- Grid settlement: `gridQualityFactorFor` is read at harvest completion (`crop-completion-harvest.ts`, `crop-completion.ts`) and in the observation `harvestExplainView`; it carries cell-level water/nutrient/thermal quality into the lot.
- The matching counterfactual artifact is `src/farmbench/runner/lifecycle-drivers-environmental.ts` — `COUNTERFACTUAL_SPECS` contains `spatial-convective-rain-farmer` as
  `soilLens('spatial-convective-rain-farmer', 'soil.waterMm + N', FERTILE, DEPLETED, ['even-rain', 'convective-patch'])`.
  That is a direct state patch to soil water/N, not a simulation of correlated rain across fields.
- `docs/reference/scripted-year-baseline.json` (mtime 2026-11-30, older than the current source) records seed 1 `profitCents: -23045970`, `harvestedCropLots: 0`. It is stale relative to the Dec 19 source and is not evidence about the current engine.

## Runtime probe (seed 1, `runtime-probed`)

- `runLensCounterfactual('spatial-convective-rain-farmer', '1')` returned: `carefulNavCents 22053421`, `controlNavCents 21921633`, `navDeltaCents 131788`, `deltaCents 131788`, `pass: true`.
- The artifact-level delta is therefore nonzero ($1,317.88), but it measures a soil-water/N state transformation, not the effect of field layout.
- On seed 1, six candidate field centroids differ by 2.5–6.2 km (r = 0.48–0.75), and their seasonal rainfall totals differ by ~7% (207.9–228.8 mm); the shared wet-day state makes their daily precipitation correlation 0.97+, so the expected diversification benefit is modest.
- A 120-day fallow agronomy probe over identical soils 10 km apart produced max soil-water divergence 0.9 mm (mean 0.03 mm) because both fields settled to the 80 mm wilting point.

## What works

- Per-field weather genuinely reaches soil water and therefore the water-stress yield path (`runtime-probed` soil-water divergence is small but nonzero).
- The environmental counterfactual registry covers this prompt id and runs; `pass: true`.
- `gridQualityFactorFor` is consumed by harvest completion, so per-cell truth is not merely diagnostic when a field is gridded.

## What is broken or missing

1. **Diversification is only weakly rewarded** (F-02, High). Because the wet/dry sequence is regional, a diversified footprint cannot avoid the season's dry spells or wet weeks; only the amount differs. The measured seasonal precip range is ~10% and the daily correlation is 0.97+. A fixed-seed 365-day year therefore does not reward diversification in the way the premise implies.
2. **Acquired fields never reach the grid quality path** (F-01, High), so a multi-field diversified operation gets no cell-level yield feedback on the fields that make it diversified.
3. **The artifact-level counterfactual is a proxy** (F-08, Low). `soilLens` patches state directly; it cannot catch a regression that breaks field-location correlation.
4. **No profitable fixed-seed year baseline is demonstrated** (Medium, scope-adjacent). The committed scripted-year artifact is negative for every seed and ships 0 harvested lots; it predates the current source, and no fresh 365-day seed-1 run was executed in this audit pass.

## Fixes

- Fix F-02 (spatial wet/dry draw) and F-01 (attach grid on acquired fields); then run a fixed-seed pair of concentrated vs dispersed layouts and pin the difference in a test.
- Replace the `soilLens` counterfactual with a real two-layout spatial-convection lens (or document it as a proxy and add a separate layout counterfactual).
- Regenerate/lock `docs/reference/scripted-year-baseline.json` after the latest source changes so the published year baseline is not stale.

## Verdict for this stage

**Not proven.** Correlation is live and not cosmetic in the weather chain, but a fixed-seed 365-day year does not yet reward spatial diversification strongly or in a testable way, and the matching counterfactual only prices a soil patch.

## Evidence

- `Runtime-probed`: `runLensCounterfactual` result; seed-1 rain totals and Pearson correlation; 120-day soil-water probe.
- `Source-verified`: `settleFieldWeatherAndSoil`, `etDeficitYieldFactor`, `gridQualityFactorFor` callers, `COUNTERFACTUAL_SPECS` entry, stale `scripted-year-baseline.json` metadata.
