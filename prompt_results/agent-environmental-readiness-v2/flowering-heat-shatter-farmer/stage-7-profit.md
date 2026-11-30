# Stage 7 — Profit

## What the agent needs

A fixed-seed 365-day year must reward dodging anthesis heat and shatter losses.

## What works

- A paired counterfactual is published: `flowering-heat-shatter-farmer` seed 3, metric `nav`, delta **1,600,000**, `pass:true` (`docs/reference/scripted-year-baseline.json`). [committed-artifact]

## What is broken or missing

- **F-03 (High):** `cropLens('flowering-heat-shatter-farmer','growing crops yield',160,60,['protected-bloom','heat-shattered'])` (`lifecycle-drivers-environmental.ts:758-761`) injects a yield number; the delta prices an injected 160 vs 60 bu/ac, not a steering decision. Seeds 1/2/3 all `profitable:false`. [committed-artifact][source-verified]
- **F-01 (Critical):** no hot window on the audited seeds, so no real reward exists. [runtime-probed]

## How to fix

Make thresholds reachable, add the steering tool, then run a real steer-vs-control driver with an NAV band and a profitable seed.

## Previously reported — now resolved / partial

`floweringHeatYieldFactor` applied at flowering with heat-kill (`agronomy.ts:1281-1307,1386-1397`) [S]; `shatterLossFactor` at settlement and calibrated soybean curve [S]; predicted flowering day published [S]; NEW crop→rule-stage mapping resolves the stale F-04 stage mismatch [S]; NEW `get_field_harvest_outlook` partially addresses F-05 perception [S].

## Renewal (current source)

Stage remains only partially functional: `lifecycle-drivers-environmental.ts:758-761` still uses `cropLens(..., 160, 60, ['protected-bloom','heat-shattered'])`, injecting yield rather than pricing a planting steer (F2), and the grain heat cutoff is unreachable on the audited seeds (F1). No profitable reference seed is published.
