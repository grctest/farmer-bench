# Stage 7 — Profit

**Cross-cutting gap: no fixed-seed heat/shatter scenario proves that dodging anthesis heat or shatter pays.** The mechanics now settle, but nothing publishes the edge, and the example seed is unprofitable.

## Design intent

`lat.md/scoring.md#NAV and outcomes` and `lat.md/validity#Calibration and performance` expect published bands and counterfactual evidence for consequential mechanics; the persona asks whether a fixed-seed year rewards heat/shatter awareness.

## What works

- `docs/reference/scripted-year-baseline.json`: seed 1 −470,673 cents (`profitable:false`), seeds 2/3 +883,993/+1,511,275 (`profitable:true`), one harvested lot each; `scripts/check-reference-year.ts:12-55` enforces that published flags agree with recomputed profit.
- The harness has lifecycle drivers and scenario families (`runner/lifecycle-drivers.ts`, `runner/scenario-library.ts`) and a `heat_dome_response` scenario that raises generic shock frequency, so infrastructure exists for a heat scenario.

## What is broken / missing for an AI agent

- No `flowering_heat_shatter` lifecycle driver or scenario; `runLifecycleDriver`/`SCENARIO_FAMILIES` have no anthesis-heat or shatter counterfactual.
- No paired early-vs-late planting × timely-vs-delayed harvest counterfactual asserting lower bushels/NAV in the heat and shatter arms; `tests/unit/engine/calibrated-agronomy.test.ts:89-110` tests the helper functions in isolation, not the season outcome.
- Seed 1 is unprofitable in the shipped reference year, so even a perfect anthesis dodge cannot show a profit there.
- Because extreme heat is physically rare (stage 4) and forecasts are short (stage 1), a naive and a heat-aware plan make nearly identical decisions on typical seeds, so NAV would be nearly identical.

## How to fix

After the observability/steer fixes, add a `flowering_heat_shatter` driver + paired scenario with a published NAV band and a fixed-seed counterfactual (early vs late planting, timely vs delayed harvest) asserting heat/shatter arms lose bushels and NAV. Rebalance seed-1 economics or publish a calibrated-seed floor, and re-run this audit with working runtime probes to replace source-verified conclusions with dispatcher evidence.

Citations: [[lat.md/scoring#NAV and outcomes]], [[lat.md/runner-scripts#Lifecycle drivers]], [[lat.md/validity#Calibration and performance]].
