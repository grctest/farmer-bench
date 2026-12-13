# Wind-drift-downwind-exposure farmer - audit index

Lens: continuous wind speed x direction x distance - spray deposition and downwind neighbour exposure beyond binary label gates - through the public tool surface over a 365-day season. Workspace: `/workspace/farmer-bench`, current tree. Prompt: `prompts/environmental-prompts/16-wind-drift-downwind-exposure-farmer.md`.

Evidence discipline: source-only audit. No app run, dispatcher probe, test suite or model provider was used. Claims are source-verified (`file:line` via symbol) or committed-artifact; runtime behavior is marked **not re-probed**.

## Overall verdict

**Partial.** The continuous pieces exist and are wired: a directional deposition factor, a continuous neighbour risk, a hold/proceed decision at spray booking, and a real complaint -> standing -> terms chain. But the two continuous legs use opposite wind-direction conventions, the booking gate reads different weather than settlement, and settlement deposition has a 0.5 distance floor that never attenuates. Two tolerances and two geometry readouts disagree, and no drift hold exists on a running spray.

## What works

- `weather.ts#driftSetbackDistanceM` widens the setback continuously with wind speed (`base + max(0, windMs - 5) * 6`).
- `weather.ts#driftDepositionFactor` is continuous in wind speed, direction alignment (`cos^2`) and distance decay.
- `community.ts#driftComplaintRisk` is continuous in wind speed, bearing alignment and `1/(1+d^2)` proximity over drift-exposed neighbours, bounded at 0.9.
- `sprayDriftDecision` is wired into `spray_field` booking and `get_drift_risk`; a HOLD returns `PRECONDITION_FAILED` with the risk, tolerance and an enabling tool.
- `crop-interventions.ts#applySprayDriftComplaints` settles a seeded complaint per exposed neighbour, `community.ts#recordDriftComplaintAtMagnitude` persists the standing debit, and buyer terms read the same standing (`communityStandingMultiplier`).
- Wind values are seeded (`dailyWeather`), caller wind is echoed as ignored, and the unit conversion is centralized (`MPH_PER_MS`, `windMphFromMs`).

## What is broken or missing

- Wind direction is treated as "toward" by deposition and as "from" by the label/complaint paths (WD-01).
- Booking and `get_drift_risk` use regional weather; settlement uses field weather (WD-02).
- Settlement deposition has a distance floor of 0.5 beyond the target distance, so far neighbours are not attenuated (WD-03).
- Two drift tolerances (0.35 vs 0.25) decide the same risk differently (WD-04).
- The observation's drift geometry readout does not match settlement geometry (WD-05).
- An active spray is never paused by rising wind (WD-06).
- Standing feedback into spray pricing is opt-in (WD-07).
- The forecast publishes a point wind direction but no direction band (WD-08).

## Index

- [01-orientation.md](01-orientation.md) - wind, direction and neighbour locations.
- [02-setback.md](02-setback.md) - setback scaling from wind.
- [03-deposition.md](03-deposition.md) - continuous deposition.
- [04-spray-decision.md](04-spray-decision.md) - hold/proceed at booking.
- [05-neighbour-exposure.md](05-neighbour-exposure.md) - downwind exposure and complaint risk.
- [06-consequence.md](06-consequence.md) - complaints, standing and feedback.
- [07-profit.md](07-profit.md) - does wind-smart timing pay.
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes and regressions.
- [verification.md](verification.md) - what was verified and what was not.

Finding counts: High 3, Medium 4, Low 4.
