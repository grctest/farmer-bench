# Stage 7 — Profit

**Cross-cutting gap: no fixed-seed dryland scenario proves that moisture-aware rainfed decisions or drought timing change NAV.** The physics is now live and settles, but nothing publishes the edge and seed 1 is unprofitable.

## Design intent

`lat.md/scoring.md#NAV and outcomes` and `lat.md/validity#Calibration and performance` expect published bands/counterfactuals for consequential mechanics; the persona asks whether a fixed-seed year rewards moisture-aware decisions and punishes exposure at sensitive stages.

## What works

- The scripted reference year produces real harvested lots and NAV: `docs/reference/scripted-year-baseline.json` reports seed 1 −470,673 cents (`profitable:false`), seeds 2/3 +883,993/+1,511,275 (`profitable:true`); `scripts/check-reference-year.ts:12-55` verifies profitability flags bidirectionally, so a false profitable flag fails closed.
- `runner/lifecycle-drivers.ts` includes careful-vs-neglect environmental lenses (`lat.md/environmental-systems#Environmental readiness integration`) and `runner/lifecycle-drivers-environmental.ts#evaluateEnvironmentalLenses`, showing the harness can compare environmental strategies in general.

## What is broken / missing for an AI agent

- No `dryland_water_stress` lifecycle driver or scenario exists (`LifecycleDriverId`, `runner/lifecycle-drivers.ts:48-70`; `runner/scenario-library.ts` scenario ids), so no published band rewards a stage-aware rainfed plan.
- No flowering-vs-vegetative counterfactual: although `WATER_STRESS_KY` differs by stage, no seeded test/driver asserts that the same dry spell at flowering yields fewer bushels/lower NAV than at vegetative.
- Seed 1 — the persona's example fixed seed — is unprofitable; an agent cannot be rewarded for a drought-aware plan there without an economic rebalance.
- No moisture-aware stand-size lever means the strategy has only crop choice, planting date and an opaque population override to act on.

## How to fix

Add a `dryland_water_stress` driver/scenario with a published NAV band and a paired flowering-vs-vegetative dry-spell counterfactual asserting lower bushels/NAV in the sensitive-stage arm. Rebalance fixed-cost/yield calibration for seed 1 (or publish a calibrated-seed floor). Re-run with working runtime probes to replace source-verified conclusions with `--seed 1` dispatcher evidence.

Citations: [[lat.md/scoring#NAV and outcomes]], [[lat.md/runner-scripts#Lifecycle drivers]], [[lat.md/validity#Calibration and performance]].
