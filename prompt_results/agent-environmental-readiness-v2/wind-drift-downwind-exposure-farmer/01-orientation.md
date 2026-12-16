# Stage 1 - Orientation

## What works (source-verified)

- The daily weather record carries continuous wind speed (`windMs`) and
  direction (`windDirectionDeg`), and `get_weather_forecast` publishes them for
  1-7 days with confidence bands.
- Neighbours are persisted with distance and bearing
  (`neighbour.distanceKm`, `neighbour.bearing`), and
  `src/farmbench/engine/community.ts#nearestSensitiveNeighbour` resolves the
  closest sensitive one.
- Field positions come from `fieldLocationFromId` (or a persisted microclimate
  location), the same geometry the drift math uses.
- `get_climate` gives the regime.

## Gaps for an agent

- No readout shows the downwind bearing to each sensitive neighbour for
  today's wind, nor the projected deposition - the agent must do the geometry
  itself (Medium, shared with stage 3/5).
- Wind is published as a daily scalar; the spray gate reads the same day value,
  so within-day wind shifts are not modelled (design fact, Low).

## Verdict

**Exposed and functional** for wind and neighbour geometry.
