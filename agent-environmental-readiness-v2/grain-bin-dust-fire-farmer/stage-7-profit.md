# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward cooling and drying and punish hot bins, or are scores cosmetic?

## What works

- Cooling/drying actions mutate real lot state and post costs (`drying.ts`), dust-fire entry loss and wet-bin shrink change quantity/value/grade, and sale prices are graded and reconciled (`lat.md/scoring.md#NAV and outcomes`). So the mechanics are not purely advisory at the state level.
- `docs/reference/scripted-year-baseline.json` has profitable seeds 2/3 and unprofitable seed 1; the scripted driver dries and delivers lots before `sell_spot` (per the CHANGELOG and scripted source), so grade/moisture settlement is regression-covered.

## What is broken / missing for an agent

- **No grain-safety driver, persona, scenario or counterfactual.** `bin_entry`, `prep_bin`, `aerate` and `get_bin_safety_status` are absent from `runner/lifecycle-drivers.ts`, `scenario-library.ts` and `runner/scripted.ts` (only drying appears in the scripted flow). `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no bin/grain lens. No published evidence shows a bin-safe agent beating a hot-bin one (F-51-03).
- Seed 1 is unprofitable; even correct cooling/drying can only shrink a structural loss, so the edge is not a winning strategy in the published benchmark.
- Because the sale regrade undercuts smoke damage (stage 6), the realised cash difference between safe and hot bins is smaller than the engine intends.

## How to fix

Add a `grain_safety` lifecycle driver/scenario with bin-safe vs hot-bin arms on seed 1, assert the safe arm's delivered bushels and revenue exceed the hot arm's, and publish a NAV band in the reference artifact. Fix stage 6 first so the measured delta reflects the intended dock.

**Docs:** `lat.md/runner-scripts#Lifecycle drivers`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/agent-readiness.md#Environmental-effect prompts`.
