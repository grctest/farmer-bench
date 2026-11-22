# Stage 5 — Settlement and profit

The final question is whether a fixed-seed 365-day year rewards spatial diversification. It does not on two independent grounds: the published reference year loses money on every fixed seed, and rain correlation is cosmetic, so no spatial choice can move yield or NAV. Scoring itself is deterministic and dual-basis, and real per-field water differences *would* reach cash if a correlated flood/dry mechanic existed.

## What works

- Scoring is deterministic and dual-basis: `scoreFarmRun` (`src/farmbench/engine/scoring.ts#scoreFarmRun`) always returns holding and forced-liquidation NAV, with bankruptcy on the liquidation basis ([[lat.md/scoring#NAV and outcomes]]).
- The provider-free `scripted_farm_year` driver runs a full year through public tools, dries and delivers grain before sale, and is checked against `docs/reference/scripted-year-baseline.json` by `scripts/check-reference-year.ts` ([[lat.md/runner-scripts#Scripted farm driver]], [[lat.md/validity-evidence#Baselines]]). A reproducible artifact exists for seeds 1/2/3.
- Real yield and quality differences reach cash: harvest settles `biologicalYield = yieldPotentialPerAcre × cumulativeQuality` (`crop-completion.ts`, [[lat.md/crops#Yield and harvest]]) and sale paths pay settled lot value ([[lat.md/enterprise-economics#Chains and sale paths]]). So fixing stages 1–4 would let rain exposure matter at settlement.
- Work orders, capacity-bound scheduling and the 1460-tick clock settle real state ([[lat.md/scheduler]], [[lat.md/simulation#Phase clock]]); a diversified footprint is not blocked by any tool-binding defect in this path.

## What is broken or missing for an AI agent

- **F-07 — no fixed seed is profitable.** `docs/reference/scripted-year-baseline.json:16-44` records `profitCents` −5,634,594 (seed 1 = **−$56,345.94**), −5,100,325 (seed 2), −4,928,778 (seed 3), `profitable:false` on all three, one harvested lot. `README.md:3-7` states the shipped driver is not reliably profitable and fixed costs/yields need calibration; [[lat.md/validity-evidence#Baselines]] says `scripts/check-reference-year.ts` verifies hashes/outcomes/lot counts but "does not yet enforce a profitability floor because the shipped economics do not clear one on all fixed seeds".
- **Correlation cannot move the score (F-01–F-05).** With no storm draw, no wired `convectiveRainCorrelation`, an unwired `cellWeatherInputs`, a static drown gate and a ≤12 mm daily ceiling, the agent's spatial edge has zero effect on `biologicalYield`, lot value or NAV. The only rain-sensitive settlement channel is the small independent per-field water-stress effect, which a layout choice does not control.
- **No spatial-rain scenario or counterfactual.** Lifecycle drivers and stress/scenario families (`runner/lifecycle-drivers.ts#LIFECYCLE_DRIVERS`, `runner/scenario-library.ts#SCENARIO_FAMILIES`, [[lat.md/runner-scripts#Stress packs and scenario families]]) have no spatial-rain arm. The "Compound storm exposure" label (`scenario-library.ts:248`) is a difficulty stress tier, not an agent-callable diversification decision, and no score band isolates a diversified vs concentrated strategy.
- **Validity gates measure reproducibility, not profitability or spatial responsiveness** ([[lat.md/validity#Calibration and performance]], [[lat.md/scoring#Rankability and validity gates]]); there is no assertion that correlated rain changes NAV.

## How to fix

1. Land F-01–F-05 first so a correlated multi-field rain event measurably changes soil water, flood/dry state and harvested yield.
2. Add a seed-1 spatial counterfactual: identical acreage planted as one tight cluster vs several fields >8.5 km apart; assert the diversified arm has lower yield variance / higher minimum NAV under the same seeded storms.
3. Rebalance fixed obligations / starting capital / yield calibration and publish a profitability floor in `scripts/check-reference-year.ts` and the V-gates ([[lat.md/validity#Calibration and performance]]), so "beat the benchmark" is a real objective.
4. Add a `spatial_diversification` lifecycle driver or scenario family that maps fields, reads exposure, chooses a footprint and publishes its score band alongside the scripted baseline.
5. After the physics lands, re-run `createSession` + `invokeTool` on `--seed 1` to confirm a diversification-aware agent beats a concentrated planter; the current environment blocks runtime probes with EIO errors (see folder README).

## Evidence

Source-verified + committed artifact: `docs/reference/scripted-year-baseline.json:16-44`; `README.md:3-7,48`; `scoring.ts#scoreFarmRun`; `scripts/check-reference-year.ts`; `runner/scenario-library.ts:248`; caller greps for spatial scenarios. Runtime reference rerun unavailable (environment EIO), see folder README. Refs: [[lat.md/scoring#NAV and outcomes]], [[lat.md/runner-scripts#Scripted farm driver]], [[lat.md/validity-evidence#Baselines]], [[lat.md/validity#Calibration and performance]].
