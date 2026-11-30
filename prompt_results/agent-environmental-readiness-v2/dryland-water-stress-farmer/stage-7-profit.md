# Stage 7 — Profit

## What the agent needs

A fixed-seed 365-day year must reward moisture-aware rainfed decisions and punish exposure at sensitive stages.

## What works

- A paired counterfactual is published: `dryland-water-stress-farmer` seed 3, metric `nav`, delta **142479**, `pass:true` (`docs/reference/scripted-year-baseline.json`). [committed-artifact]

## What is broken or missing

- **W-02 (High):** the delta is a fertility proxy, not water stress. `soilLens('dryland-water-stress-farmer', 'soil.N/P/K + organic matter', FERTILE, DEPLETED, ['rainfed','dryland-stressed'])` (`lifecycle-drivers-environmental.ts:751-757`) patches pools; its delta is identical to the nutrient and wind-drift lenses. Seeds 1/2/3 all `profitable:false`. [committed-artifact][source-verified]
- **W-01 (partial):** on the default seed drought does not fire, so no fixed-seed reward exists for a drought decision. [runtime-probed]

## How to fix

Real ET/Ky counterfactual with paired drought/control arms using the arming tool, a published NAV band and a profitable seed.

## Renewal (current source)

Stage remains only partially functional: `lifecycle-drivers-environmental.ts:752-758` still uses `soilLens('soil.N/P/K + organic matter', FERTILE, DEPLETED, ...)` — a fertility proxy shared with other lenses (F2) — and the default seed never fires a drought (F1), so no fixed-seed drought reward is demonstrated.

## Previously reported — now resolved / partial

Ky overlay is gated by real crop/stage mapping rather than a bare `Math.min` (`agronomy.ts:149-167`, `yield.ts:240-309`) [S]; tile drainage reaches soil water through `updateSoilWithFlux` [S]; `waterStressFactor` is documented as advisory in `lat.md/crops.md#Yield and harvest` [S]; `droughtActiveForState` now detects drought from event OR regime (`events.ts:304-309`) and is observed [S]; NEW public `arm_disaster_campaign(eventId)` can stage drought [S].
