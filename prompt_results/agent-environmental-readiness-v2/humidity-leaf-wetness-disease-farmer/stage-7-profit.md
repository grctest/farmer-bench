# Stage 7 — Profit

See [README.md](README.md). This stage asks whether a fixed-seed 365-day year rewards wetness-aware disease control and punishes neglect through yield.

## What works

- The wetness → pressure → `fieldPestQuality`/harvest `diseaseSeverityYieldFactor` chain reaches graded lots, cash and NAV through `market-sale-paths.ts#qualityAdjustedPriceCents` and `scoring.ts#scoreFarmRun`. [[lat.md/crops#Yield and harvest]] [[lat.md/scoring#NAV and outcomes]]
- The reference year is profitable on seeds 2–3 (+883,993 / +1,511,275 cents) and unprofitable on seed 1 (−470,673 cents) in `docs/reference/scripted-year-baseline.json`, with published flags verified against recomputed profit.
- 1460-tick clock and dual-basis scoring are intact.

## What is broken / missing for an agent

1. **No wetness/disease scenario or counterfactual.** `src/farmbench/runner/lifecycle-drivers.ts` and `scenario-library.ts` have no humidity/leaf-wetness case; `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no disease-pressure arm. There is no published humid-vs-dry NAV band.
2. Realized pressure is modest (probe ceiling ~0.2 for gray leaf spot at 400 GDD), so the harvest haircut alone is small; the larger quality effect happens per tick, but a naive and a wetness-aware agent may still land in the same lot grade.
3. Seed 1 remains unprofitable, so "turn a profit" is not demonstrable on the example seed.

## How to fix

- Add a `disease_wetness_response` driver with a humid/untreated vs dry/fungicide counterfactual; assert `NAV(wetness-aware) > NAV(neglect)` in a wet seed-year and publish the band.
- Calibrate the disease profile loss/degree-day threshold so a genuinely wet season moves grade; keep `profitable` flags bidirectionally verified.
- Re-run a seed-1 dispatcher probe once the injected `EIO` on `bun` clears.
