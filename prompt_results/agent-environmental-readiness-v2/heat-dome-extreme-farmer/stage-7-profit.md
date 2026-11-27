# Stage 7 — Profit

**Verdict: No heat-dome profit proof.** All shipped seeds are unprofitable, the dome never fires, and the lens counterfactual injects a synthetic yield band.

## Design intent

Root `README.md` says profitability flags are checked against recomputed profit; `lat.md/validity#Exploits, metamorphic, and counterfactual` requires decision-pricing counterfactuals.

## Traced caller chain

`scoring.ts#scoreFarmRun` → reference artifact; counterfactual → `runner/lifecycle-drivers-environmental.ts#environmentalLensCounterfactual:120-137`.

## What works (source-verified)

- NAV/profit and hashes are published and re-verified; the event/compound arithmetic is deterministic.
- A dome that actually fired would mutate stands via the heat-kill path (Stage 6), so the wiring to cash exists in principle.

## What is broken / missing for an AI agent

- `[runtime-probed from artifact]` Seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`.
- `[runtime-probed]` The dome does not fire on any shipped seed (Stage 3); `[source-verified]` the `heat-dome-extreme-farmer` counterfactual (`lifecycle-drivers-environmental.ts:759-762`) is `cropLens(..., 160, 40, ['shaded','heat-dome'])`, whose `cropTransform:272-304` injects a fixed corn stand at 160 vs 40 bu/ac. The reported `deltaCents 1,920,000, pass:true` is a yield sensitivity, not a dome-planning reward.
- No `heat_dome_year` driver/scenario exists (source scan).

## How to fix

Add a `heat_dome_year` driver with paired "avoid the dome window" vs control arms using the real event/severity path, assert a NAV band, and publish a fixed-seed floor. Replace the synthetic yield counterfactual with one that perturbs dome trigger/severity under seeded weather.
