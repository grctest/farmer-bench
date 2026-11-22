# Stage 6 — Seasonal outcome

The persona expects yield and marketing settlement to reflect the *realized* water regime, not the forecast. Yield does reflect realized rain — but only through the legacy soil-water path, and the calibrated precipitation structure adds nothing. Marketing is outside this audit's scope except where rainfall directly changes it; no rain-driven price or settlement channel exists, and fixed costs swamp any water-driven yield difference in the reference year.

## What works

- Yield settlement is tied to realized state. Harvest derives biological yield from `yieldPotentialPerAcre × cumulativeQuality` (`src/farmbench/engine/crop-completion.ts:786-789`), and `cumulativeQuality` is the season's folded stress index — including water stress from realized soil water (`agronomy.ts:1127`; [[lat.md/crops#Crops and soil#Yield and harvest]]). A dry realized season therefore lowers yield; a wet one can raise it up to the crop's stress-free potential.
- Water-stress pricing is stage-aware and calibrated in shape: `WATER_STRESS_KY`, `etDeficitYieldFactor` and `waterStressStageFor`/`waterStressCropIdFor` (`src/farmbench/engine/yield.ts:121-166`, wired from `agronomy.ts:106-121`) apply `1 − Y/Ym = Ky·(1 − ETa/ETm)` by growth stage.
- Rain-adjacent settlement channels are real: grain quality discounts for pre-harvest rain (`crop-quality.ts:35-58`), tile-blowout cost rolls (`agronomy.ts:584-610`), lodging from wind+rain (`yield.ts:281-312`), and controlled-drainage retention (`agronomy.ts:698-701`). [[lat.md/land-water#Land, leases, and water#Drainage]]
- Scoring is stable and dual-basis: `scoreFarmRun` (`src/farmbench/engine/scoring.ts#scoreFarmRun`) always carries holding and forced-liquidation bases. [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]

## What is broken or missing for an AI agent

- **The water regime that reaches yield is not the calibrated one.** `crop-completion.ts` harvest settlement reads the legacy-rain-fed `cumulativeQuality`; `AMES_ANCHOR`, `WET_DRY_MARKOV` and `PRECIPITATION_GAMMA` never enter yield or quality. There is no counterfactual in which a "correct" rain band changes NAV, so the persona's edge cannot be expressed in the score.
- **No rain-to-market channel, and marketing is out of scope anyway.** Gate 5 of the prompt allows only rainfall-driven marketing effects; none exist — prices come from market catalogs, not rainfall, and this audit does not assess them. The only rainfall-adjacent cash effects are cost-side (blowout, drying, quality discounts), not a reward for reading the regime. [[lat.md/events-markets#Events and markets]]
- **No reconciliation of the water regime at harvest.** There is no harvest-result field echoing `seasonPrecipMm`, `amesAnchorGapMm`, `wetDaysRealized` or `rainBandDays`, so an agent cannot audit whether its rain-based plan actually changed the outcome.
- **Reference outcome is unprofitable regardless.** The committed scripted year harvests exactly one lot and loses money on every seed (see [stage 7](stage-7-profit.md)); any water-driven yield difference is smaller than the fixed-cost gap.

## How to fix

- After F-01 lands, add a harvest reconciliation block to the result data and `buildObservation`: realized season precipitation, anchor gap, wet-day count, and the water-stress yield delta attributable to the regime.
- Add a seeded counterfactual test (calibrated-rain arm vs neutral arm) asserting a measurable NAV/yield difference, proving the regime reaches settlement rather than stopping at observation.
- Keep marketing out of scope; do not add a rain-priced grain channel merely to make the persona profitable — fix the rain physics and the fixed-cost/yield calibration instead. [[lat.md/validity-evidence#Validity evidence#Baselines]]

## Evidence

Source-verified: `crop-completion.ts:786-789`; `agronomy.ts:106-121,584-610,698-701,1127`; `yield.ts:40,121-166,281-312`; `crop-quality.ts:35-58`; `scoring.ts#scoreFarmRun`; `docs/reference/scripted-year-baseline.json`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
