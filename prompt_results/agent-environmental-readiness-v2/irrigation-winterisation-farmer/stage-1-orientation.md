# Stage 1 — Orientation

Question: does the agent see irrigation-system presence, winterisation status and the deadline?

## Design intent

`lat.md/land-water.md` and `lat.md/machinery-labor.md` define the winterisation deadline and the status an agent must watch.

## What works (source-verified)

- `hasIrrigationSystem` (`water-rights.ts:816`) gates whether the hazard applies; `winterisationStatus` (`:677-695`) exposes `winterised`, `overdue` and `dueDay` (= `WINTERISATION_DEADLINE_DAY`, 280, `:645`).
- Observation publishes winterisation state and a freeze-risk hint (`observe-views.ts:1048`, `freezeRiskTonight`), plus the enabling tool for close-out.

## What is broken / missing for an AI agent

- No orientation blocker remains. The one seam that matters is stage 3: the surface advertises `servicePivot` as a service action, but that action does not set the winterised state the agent is observing.

## How to fix

Keep the status view; in `manage_water_ops` documentation, point the agent to `winterise_irrigation` as the only close-out action.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: `hasIrrigationSystem` (`water-rights.ts:816`) gates whether the hazard applies; `winterisationStatus` (`:677-695`) exposes `winterised`, `overdue` and `dueDay` (= `WINTERISATION_DEADLINE_DAY`, 280, `:645`). Governing symbols re-verified in `src/`: `fieldInfrastructureServiceFactor`, `dailyWeather`, `weatherYearFor`. Leading caveat: [Medium] `servicePivot` still does not winterise and no paired priced lens exists.
