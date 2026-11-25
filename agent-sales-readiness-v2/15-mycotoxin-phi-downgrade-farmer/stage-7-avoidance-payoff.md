# Stage 7 — Avoidance payoff

The prompt asks whether a compliant harvest and a wet-held/PHI harvest produce a real cash difference under seed 1. The mechanics for a penalty exist, but the committed evidence does not publish a compliant-versus-flagged counterfactual and no seed is profitable, so an agent cannot verify the payoff from the published artifacts.

## What works

- Compliant route: a dry, PHI-clean lot keeps its harvest grade (`src/farmbench/engine/crop-completion.ts:1115-1127`) and settles at the graded `sell_spot` price (`:468-489`). [[lat.md/events-markets#Markets and prices]]
- Penalty route: PHI sets `sample` (`:1115`) and high mycotoxin risk sets `sample` at sale (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:389-393`); `GRADE_DISCOUNTS['sample'] = 0.15` (`src/farmbench/engine/market-sale-paths.ts:36`) lowers the graded quote. Residue failure rejects the sale and posts a fine plus a 10-point standing loss (`src/farmbench/tools/livestock/registry-livestock-sales.ts:378-420`). [[lat.md/compliance-trade#Food safety]]
- `docs/reference/scripted-year-baseline.json` records 12 named mechanic scenarios, including `grade_moisture_settlement`, with positive target cash flow asserted by `tests/unit/runner/p0-driver-evidence.test.ts:63-70`.

## What is broken or missing for an AI agent

- **F-06 — no avoidance counterfactual.** There is no published compliant-vs-wet-held/PHI pair with a cash or NAV delta, so the "avoidance payoff" cannot be measured from artifacts; the grade_moisture scenario nets `profitCents: -6309`.
- **F-04:** the sample haircut can be bypassed for premium-signalled lots (`market-sale-paths.ts:164-179`), which would flatten the counterfactual if it were added.
- No fixed seed is profitable, and the published profit prose disagrees with the committed artifact (F-07).

## How to fix

- Add a `compliance_penalty_counterfactual` scenario that runs the same seed with (a) PHI-respecting/dry harvest and (b) PHI breach + wet holding, publishing both cash, grade and standing deltas and asserting the flagged arm loses money.
- Apply the `premiumSignalled` fix from stage 4 first so the counterfactual is meaningful.

## Evidence

Source-verified: `crop-completion.ts:1115-1127`; `markets-tool-sell-spot.ts:389-393,468-489`; `market-sale-paths.ts:36,164-179`; `registry-livestock-sales.ts:378-420`; `docs/reference/scripted-year-baseline.json`; `tests/unit/runner/p0-driver-evidence.test.ts:63-70`. Runtime probe unavailable (EIO), see folder README.
