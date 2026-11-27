# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward continuity and punish unhandled outages?

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` says storm outages settle through the power seam and are compared with careful-vs-neglect counterfactuals; `lat.md/season-workflows.md` fixes 365 days.

## What works (source-verified)

- The engine makes outages costly: automation skip (stage 4), generator fuel posting (stage 3), `power_outage` incident loss 12,000 cents/day (`emergency-response.ts:77-93`) and a NAV write-down on automation capital (`scoring.ts:449-456`).
- A lens id `storm-outage-automation-farmer` exists with arms `['grid-up','outage']` (`lifecycle-drivers-environmental.ts:933-939`).

## What is broken / missing for an AI agent

- **High:** the lens is `powerLens(...)` (`:522-559`) — it patches `availabilityFactor` (1 vs 0.4) plus a synthetic electricity lot and never reports a grid outage, burns fuel, skips a rule, or responds to an incident. `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` (`:788`) defaults to `days = 1`; `runAllLensCounterfactuals` (`:830-838`) uses that default. No 365-day continuity profit evidence exists.
- The campaign outage-step gap (stage 5) means even a driver that arms a storm campaign would not cut power through that step.
- `lifecycle-drivers.ts` has no continuity driver comparing generator-refuelled vs unhandled outages across a season.

## How to fix

- Add a 365-day `storm_continuity` driver that reports a bounded outage on a fixed seed, refuels/responds in the careful arm, and compares realized NAV, fuel cost, incident losses and automation executions.
- Fix the campaign `power_outage` mapping before using campaigns as evidence.
