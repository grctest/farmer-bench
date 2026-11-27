# Stage 7 — Profit

See [README.md](README.md). This stage asks whether a fixed-seed 365-day year rewards wind-smart timing and punishes drift damage to standing.

## What works

- Complaints → standing → signed NAV adjustment is real (`scoring.ts:221-224,330-359`), so drift now has a score channel; the prior audit's "standing is cosmetic in score" is resolved.
- Drift efficacy loss and spray-resistance drift (`crop-operations.ts:598-640`, `agronomy.ts:905-910` `driftRecently`) can reduce realized quality, so windy sprays can cost yield.
- The reference year is profitable on seeds 2–3 (+883,993 / +1,511,275 cents) and unprofitable on seed 1 (−470,673 cents) in `docs/reference/scripted-year-baseline.json`; flags are verified against recomputed profit. A `nuisance_complaint` driver/scenario exists (`lifecycle-drivers.ts:214-219`, `scenario-library.ts:185-190`) and standing is one of `ENVIRONMENTAL_LENSES`.

## What is broken / missing for an agent

1. No dedicated `drift_response` driver or calm-vs-windy counterfactual: `src/farmbench/runner/scenario-library.ts` has no drift scenario, and `ENVIRONMENTAL_LENSES` includes `standing` but not directional drift exposure.
2. Wind-smart timing cannot be rewarded through a hold/proceed gate ([stage 4](stage-4-spray-decision.md)); with drift advisory-only, a wind-aware and a naive sprayer get the same dispatch decision.
3. Seed 1 remains unprofitable, so "turn a profit" is impossible on the example seed.

## How to fix

- Fix [stage 4](stage-4-spray-decision.md), then add a `drift_response` driver that sprays only in calm/away-from-neighbour windows and publish a NAV band; assert `NAV(calm-timed) > NAV(windy)` and a lower standing/NAV after windy downwind sprays.
- Extend the environmental lens set with a directional drift exposure arm; keep published profitability flags bidirectionally verified.
