# Stage 7 — Profit

**Cross-cutting gap: no fixed-seed light scenario proves that day length or solar changes NAV.** The settlement chain is real, but the shipped driver and scenario set never exercise a light-aware strategy, and seed 1 is unprofitable.

## Design intent

`lat.md/scoring.md#NAV and outcomes` defines dual-basis NAV; `lat.md/validity-evidence`/`lat.md/agent-readiness` expect published counterfactuals proving a mechanic changes the score. The persona asks whether a fixed-seed 365-day year rewards synchronising sensitive stages with light and thermal time.

## What works

- Harvest factors reach real bushels: `biologicalYieldPerAcre` → `harvestedYield` → graded inventory lots (`crop-completion.ts:815-868`), sold through `sell_spot` after dry/haul in the scripted driver; `scoreFarmRun` (`scoring.ts#scoreFarmRun:718`) reports holding and forced-liquidation NAV, and `scripts/check-reference-year.ts:12-55` verifies published `profitable` flags bidirectionally against recomputed profit.
- Reference artifact `docs/reference/scripted-year-baseline.json`: seed 1 profit −470,673 cents (`profitable:false`), seed 2 +883,993 and seed 3 +1,511,275 (`profitable:true`), one harvested crop lot each. So seeds 2–3 demonstrate that a scripted crop year can clear a modest floor, and the published flag cannot lie.

## What is broken / missing for an AI agent

- No `sunlight`/`thermal` lifecycle driver or scenario family exists: `LifecycleDriverId` in `runner/lifecycle-drivers.ts:48-70` lists `scripted_farm_year`, `compound_disaster_year`, `heat_dome_response`, etc., but no light/thermal variant; `runner/scenario-library.ts` has no light scenario.
- Even if a light-aware plan beat a naive one in GDD terms, the only light-sensitive crop cannot mature by day 365 (stage 2), so there is no saleable lot to differentiate.
- Seed 1 — the persona's example fixed seed — remains unprofitable in the published reference year, so an agent cannot be rewarded for light planning on that seed without an economic rebalance.
- Solar differences have no yield consequence (stage 3) and day length cannot accelerate (stage 5), so a light-vs-control counterfactual would currently show identical NAV except through unrelated weather noise.

## How to fix

After the physics fixes (stages 2–5), add a `sunlight_thermal_year` lifecycle driver and a paired scenario with a published NAV band, plus a seeded light-vs-control counterfactual asserting different flowering day, yield and NAV. Rebalance fixed-cost/yield calibration for seed 1 (or publish a floor that only applies to calibrated seeds) and re-run the audit with working runtime probes to replace source-verified conclusions with `--seed 1` dispatcher evidence.

Citations: [[lat.md/scoring#NAV and outcomes]], [[lat.md/runner-scripts#Lifecycle drivers]], [[lat.md/validity#Calibration and performance]], [[lat.md/agent-readiness#Agent readiness audits]].
