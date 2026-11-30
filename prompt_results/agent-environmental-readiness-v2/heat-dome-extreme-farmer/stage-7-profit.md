# Stage 7 — Profit

## What the agent needs

A fixed-seed 365-day year must make the dome consequential and reward planning around it.

## What works

- A paired counterfactual is published: `heat-dome-extreme-farmer` seed 3, metric `nav`, delta **1,920,000**, `pass:true` (`docs/reference/scripted-year-baseline.json`). [committed-artifact]

## What is broken or missing

- **D-07 (High):** `cropLens('heat-dome-extreme-farmer','growing crops yield',160,40,['shaded','heat-dome'])` (`lifecycle-drivers-environmental.ts:762-765`) prices an injected 160 vs 40 bu/ac, not a dome decision; seeds 1/2/3 all `profitable:false`. [committed-artifact][source-verified]

## How to fix

Real dome driver/counterfactual using the arming tool with an NAV band and a profitable seed.

## Previously reported — now resolved / partial

Dome trigger/staged observation and compound stamping implemented (`events.ts:163-206,302-417`) [S]; magnitude band and calibrated severity table exist, all extremes enabled by default (`events-breadth.ts:15`, `calibrated-weather.ts:283-321`) [S]; NEW public `arm_disaster_campaign(eventId)` resolves the stale no-arming-tool gap [S]; NEW `get_extreme_outlook` publishes interval and severity midpoint (D-06 mostly resolved) [S].

## Renewal (current source)

Stage remains only partially functional: `lifecycle-drivers-environmental.ts:762-765` still uses `cropLens('heat-dome-extreme-farmer', ..., 160, 40, ['shaded','heat-dome'])`, injecting yield rather than pricing a dome decision (F3), and no dome fires on the audited seeds (F1). No profitable reference seed is published.
