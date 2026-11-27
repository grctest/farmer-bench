# Stage 7 — Profit

**Verdict: No heat/shatter profit proof.** All shipped seeds are unprofitable, and the lens counterfactual is a synthetic yield injection unrelated to anthesis heat or dryness.

## Design intent

Root `README.md` says the scripted driver is a regression driver and profitability flags are checked against recomputed profit; `lat.md/validity#Exploits, metamorphic, and counterfactual` requires counterfactuals to price decisions.

## Traced caller chain

`scoring.ts#scoreFarmRun` → `docs/reference/scripted-year-baseline.json#attempts`; counterfactual → `runner/lifecycle-drivers-environmental.ts#environmentalLensCounterfactual:120-137`.

## What works (source-verified)

- Mechanical settlement is real (Stages 5–6), so if heat thresholds were reachable dodging anthesis heat would change bushels and cash.
- The committed artifact verifies `profitable` flags against recomputed NAV.

## What is broken / missing for an AI agent

- `[runtime-probed from artifact]` Seed `"1"` profit = **−20,105,289¢**, seed `"2"` = **−26,548,381¢**, seed `"3"` = **−13,077,812¢**, all `profitable:false`.
- `[source-verified]` `cropLens('flowering-heat-shatter-farmer', 'growing crops yield', 160, 60, ['protected-bloom','heat-shattered'])` (`lifecycle-drivers-environmental.ts:755-758`) → `cropTransform:272-304` injects a fixed corn stand at 160 vs 60 bu/ac; the reported `deltaCents 1,600,000, pass:true` proves only that yield moves NAV.
- No `flowering_heat_year` driver/scenario exists (source scan of `runner/lifecycle-drivers.ts` and `scenario-library.ts`).

## How to fix

Add a `flowering_heat_year` driver with paired "steer anthesis away from heat" vs control arms using the real `floweringHeatYieldFactor` and `shatterLossFactor` paths, assert a NAV band, and publish a fixed-seed floor. Replace the synthetic yield counterfactual with one that perturbs the heat threshold or sowing date under seeded weather.
