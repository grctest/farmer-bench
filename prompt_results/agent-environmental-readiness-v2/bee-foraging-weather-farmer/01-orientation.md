# Stage 1 - Orientation

## What works (source-verified)

- `get_apiary_quality` projects siting, forage, bloom, mite and winter-risk evidence from `apiaryObservationProjection` without duplicating settlement; `get_bee_treatment_guard` reports withdrawal windows; observation alerts surface dearth, water reserve and bloom-window notices.
- Weather (tMax/tMin, rain, wind) is in the daily record and forecast.
- `manage_bees` is the registered action surface, including `forage_report`.

## Gaps for an agent

- The forage index is not per hive in the readout: there is one field-level bloom factor and a colony-level summary, so the agent cannot compare hives (Low).
- No explicit "flyable days ahead" calendar is published from the forecast (Medium, shared with stage 3).

## Verdict

**Exposed and functional**.
