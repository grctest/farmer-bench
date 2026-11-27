# Stage 7 — Profit

**Verdict: No wetness-driven profit proof.** All shipped seeds are unprofitable, and the lens counterfactual injects a synthetic yield band.

## Design intent

Root `README.md` requires recomputed profit flags; `lat.md/validity#Exploits, metamorphic, and counterfactual` requires counterfactuals to price decisions.

## Traced caller chain

`scoring.ts#scoreFarmRun` → reference artifact; counterfactual → `runner/lifecycle-drivers-environmental.ts#environmentalLensCounterfactual:120-137`.

## What works (source-verified)

- Disease pressure reaches quality and bushels (Stages 4–5), and greenhouse humidity reaches settlement (Stage 6), so the mechanic is cash-connected in principle.
- Profit/NAV flags are recomputed and fail closed.

## What is broken / missing for an AI agent

- `[runtime-probed from artifact]` Seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`.
- `[source-verified]` `cropLens('humidity-leaf-wetness-disease-farmer', 'growing crops yield', 160, 65, ['dry-canopy','disease'])` (`lifecycle-drivers-environmental.ts:778-784`) → `cropTransform:272-304` injects a fixed corn stand at 160 vs 65 bu/ac; the reported `deltaCents 1,520,000, pass:true` measures yield sensitivity, not wetness-driven disease control.
- No `humidity_disease_year` driver/scenario exists (source scan).

## How to fix

Add a `humidity_disease_year` driver with paired treated-vs-neglected arms using the real `leafWetnessHours`/`diseaseInfectionPressure`/fungicide path, assert a NAV band, and publish a fixed-seed floor. Replace the synthetic yield counterfactual with one that perturbs RH/wetness under seeded weather.
