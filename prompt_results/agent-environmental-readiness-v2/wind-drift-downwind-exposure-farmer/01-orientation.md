# Stage 1 — Orientation

Can the agent see continuous wind speed, direction and neighbour locations
before spraying?

## Tools on offer

- `get_field_status` / weather view (`observe-views.ts#projectWeatherView`)
  expose `windMs` and `windDirectionDeg` for the day.
- `get_weather_forecast` gives 0–7 day outlooks.
- Neighbours are exposed in `projectExternalities`
  (`observe-views.ts:1626-1638`): id, kind, name, `distanceKm`, `bearing`,
  `sensitiveCrop`, `standing`, `lastInteractionDay`.
- The per-field spray-stop block (`observe-views.ts:2322-2349`) reports the
  work-window status and, when the drift decision is a hold, the
  `driftDecision` code, risk and tolerance.
- The `get_drift_risk` read surfaces `setbackM`, `depositionFactor`,
  `nearestTargetDistanceM` and the buffer (`observe-views.ts:604-649`).

## What works

- Wind is continuous (m/s) with a direction in degrees, and neighbour geometry
  (distance + bearing) is available, so the inputs for a continuous model are
  all exposed.
- The observation surfaces a hold decision with the numeric risk and tolerance,
  which is more than a binary yes/no.
- `MPH_PER_MS` / `windMphFromMs` (`application-constraints.ts:24-31`) give one
  unit conversion shared by the drift and event code.

## What is broken or missing for an AI agent

- **The displayed risk is farm-level, not field-level.** `driftComplaintRisk`
  (`community.ts:743`) takes only the neighbour list and weather; it never
  receives the sprayed field's location. Two fields on opposite sides of the
  farm report the same risk to a given neighbour.
- **Unknown wind direction is treated as fully aligned.** When
  `windDirectionDeg` is undefined, `downwindDeg` is null and `alignment` stays 1
  for every neighbour (`community.ts:770-776`), inflating risk instead of
  disclosing uncertainty.
- **No continuous deposition per neighbour in the main spray read.** The
  setback/deposition read exists in a separate block, so the agent must join
  risk and deposition itself.

## Fix

1. Pass the sprayed field's `locationM` into `driftComplaintRisk` and compute
   exposure per (field, neighbour) pair.
2. When direction is unknown, return a flagged uncertainty value rather than
   assuming alignment = 1.
3. Include `depositionFactor` alongside `driftDecision` in the per-field block.
