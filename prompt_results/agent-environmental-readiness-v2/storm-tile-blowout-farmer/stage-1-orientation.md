# Stage 1 — Orientation

Question: does the agent see tile condition, drainage capacity and sediment status?

## Design intent

`lat.md/land-water.md` makes tile capacity and repairs agent-visible; `lat.md/crops.md` covers erosion and sediment.

## What works (source-verified)

- `observe-views.ts:2232-2274` publishes `tileConditionPct`, `waterwayConditionPct`, `outletBlocked`, blowout probability, effective drainage coefficient and sediment kg/ha; `observe-alerts.ts:947-948` points blown-out fields to `repair_tile`.

## What is broken / missing for an AI agent

- Sediment kg/ha is shown but has no price or NAV consequence (F-03), so the agent cannot weigh erosion in its decision.

## How to fix

Attach a published cents/kg sediment rate and expose it in the field observation.
