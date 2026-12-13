# Stage 1 - Orientation

Question: does the agent see continuous wind speed, direction and neighbour locations?

## What is exposed

- `get_weather_forecast` / the `weather` observation: today's `windMs` and `windDirectionDeg`, plus a seeded 3-day outlook band. The point forecast carries `windDirectionDeg` (`weather.ts#forecastWeather`), but the confidence object has no wind-direction interval (`WeatherForecast.confidence` has tMin/tMax/precip/et0/solar/windMs/humidity only), so the observation band omits direction (WD-08).
- `get_field_microclimate`: local versus regional weather per field, including wind, and the persisted profile with its `locationM` centroid.
- `get_drift_risk` (`tools/registry/community.ts`): seeded wind speed/direction for the day, the continuous `driftComplaintRisk`, a `sprayDriftDecision`, the sprayed crop's neighbour ids, the water-setback gate and the neighbour table.
- `get_field_status`: per-field stand and crop id; the drift geometry readout is in the observation (`observe-views.ts#driftGeometryReadout`) with wind, setback, deposition factor and a toward-sensitive flag.

## What works

- Wind is continuous and seeded, and caller-supplied wind is ignored and echoed (`ignoredArgs`).
- Neighbour identities, bearings and distances are visible in the community readout.
- A pre-spray risk number and a HOLD/PROCEED decision are available before booking.

## Gaps

- Wind direction is a point value only; there is no bounded band or shift warning (WD-08).
- The observation's geometry readout uses a fixed 30 m buffer, reports the nearest distance in kilometres under a `...M` name, and ignores town/farm neighbours that settlement charges (WD-05).
- Direction semantics are not disclosed: the same degree value is interpreted as "toward" by one readout and "from" by another (WD-01).

## Stage verdict

Exposed: mostly. Reachable: yes. Functional: reads exist but disagree with settlement in units, buffer and neighbour set.
