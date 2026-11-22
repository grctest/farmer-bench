# Stage 7 — Profit

The final test is whether a fixed-seed 365-day year rewards wetness-aware disease control and punishes neglect through yield/NAV. It does not: no published seed is profitable, and because the humidity→wetness→pressure chain is dead (stages 2–5), a perfect disease-aware policy cannot change the score relative to a naive planter.

## What works

- The clock and scoring plumbing are intact: 4 phases × 365 days = 1460 ticks (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), and `scoreFarmRun` reports both holding and forced-liquidation NAV (`scoring.ts#scoreFarmRun`; [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]).
- Yield settlement is real for the factors that are live: `biologicalYield(potential, cumulativeQuality)` (`yield.ts:23-28`) and harvest settlement from season quality (`crop-completion.ts` harvest path), with humidity reaching drydown/moisture discount (`crop-completion.ts:390-401`, `harvest-moisture.ts:126-160`). Potato blight and Fusarium timing can change grade/value at harvest (`crop-quality.ts:730-780`, `crop-completion.ts:960-993`), so disease economics are not entirely fictional — they are just not humidity/wetness-driven. [[lat.md/crops#Crops and soil#Yield and harvest]]
- The reference-year harness recomputes a committed result and fails on drift (`scripts/check-reference-year.ts`; [[lat.md/scripts-and-tooling#Scripts and tooling#Calibration and release]]).

## What is broken or missing for an AI agent

- **Every fixed seed loses ~$49k–$56k.** `docs/reference/scripted-year-baseline.json`: profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed costs/yields need external calibration and no profitability floor is enforced. A persona cannot "turn a profit" on any shipped seed, so the benchmark cannot demonstrate that its edge pays.
- **Wetness-driven disease is cosmetic to the score.** `infectionPressure` is never stored (stage 4) and `diseaseSeverityYieldFactor` (`yield.ts:335`) has no caller. The pressure an agent would act on does not reach `cumulativeQuality` or `scoreFarmRun`. Meanwhile the live quality path uses hash pressure (`agronomy.ts:305-345`) that the agent cannot influence with weather knowledge.
- **No disease-wetness driver or scenario exists.** Search of `src/farmbench/runner/lifecycle-drivers.ts`, `scenario-library.ts`, and `personas.ts` finds no humidity/leaf-wetness/disease scenario; the only "disease" scenario is a livestock disease/trade shock (`scenario-library.ts:290`). There is no published score band for a wetness-aware strategy, so success cannot be measured. [[lat.md/runner-scripts#Scripted runs and runners#Lifecycle drivers]]
- **The one fungicide settlement path is gated on product id strings and inverse quality.** `crop-completion.ts:960-968` detects fungicide via `productId.includes('fungicide')` and sets wheat/barley pressure to `1 − cumulativeQuality` (`:974`), not to a wetness-derived pressure. A wet spring does not by itself raise Fusarium risk in the score.
- **Runtime verification unavailable here.** Every `bun` binary hits injected `EIO reading ...` on `src/**`, so no seed-1 driver or dispatcher probe could be run to look for a hidden profitability path. Findings rest on source and the committed artifact. See folder README.

## How to fix

- After stages 1–5 land, add a `disease_wetness_response` lifecycle driver/scenario over the public tools with a published score band, and a counterfactual that asserts a humid-year arm has lower terminal NAV than a dry-year arm and that a timely fungicide recovers part of the gap.
- Rebalance fixed draw/rent/capital or calibrated yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates, so at least one fixed seed rewards a correct strategy ([[lat.md/validity#Publication gates]]).
- Route the persisted infection pressure into `diseaseSeverityYieldFactor` (`yield.ts:335`) and harvest timing adjustments for corn/soybean as well as wheat/barley/potato, then verify the counterfactual with the seed-1 driver once runtime is available.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json`; `README.md:3-7`; `yield.ts:23-28,335-346`; `agronomy.ts:305-345`; `crop-completion.ts:390-401,960-993`; `crop-quality.ts:730-780`; `harvest-moisture.ts:126-160`; `runner/lifecycle-drivers.ts`, `runner/scenario-library.ts:290`, `runner/personas.ts`; `scripts/check-reference-year.ts`; `scoring.ts#scoreFarmRun`. Runtime probe unavailable (environment EIO); see folder README.
