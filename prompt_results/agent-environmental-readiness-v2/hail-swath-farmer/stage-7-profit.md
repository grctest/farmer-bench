# Stage 7 — Profit

**Verdict: No swath-placement profit proof.** All shipped seeds are unprofitable, no hail event fires on seed `"1"`, and the lens counterfactual is a synthetic yield injection.

## Design intent

Root `README.md` requires recomputed profit flags; `lat.md/validity#Exploits, metamorphic, and counterfactual` requires counterfactuals to price decisions.

## Traced caller chain

`scoring.ts#scoreFarmRun` → reference artifact; counterfactual → `runner/lifecycle-drivers-environmental.ts#environmentalLensCounterfactual:120-137`.

## What works (source-verified)

- Geometry, damage and settlement are mechanically real (Stages 2–6), so an armed hail event would make location consequential in principle.
- Profit/NAV flags are recomputed and fail closed.

## What is broken / missing for an AI agent

- `[runtime-probed from artifact]` Seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`.
- `[runtime-probed]` Zero hail events on seed `"1"`.
- `[source-verified]` `cropLens('hail-swath-farmer', 'growing crops yield', 160, 50, ['unhailed','hailed'])` (`lifecycle-drivers-environmental.ts:763-766`) → `cropTransform:272-304` injects a fixed corn stand at 160 vs 50 bu/ac; `deltaCents 1,760,000, pass:true` measures yield sensitivity, not swath placement.
- No `hail_swath_year` driver/scenario exists (source scan).

## How to fix

Add a `hail_swath_year` driver with paired centroid-inside vs centroid-outside arms using the real `hailSwathIntensity`/`hailDamageForField` path, assert a NAV band, and publish a fixed-seed floor. Replace the synthetic yield counterfactual with a location counterfactual.
