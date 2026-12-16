# Stage 2 — Extreme signal

Question: can hail, derecho and blizzard actually occur with real intensity?

## What works

- **source-verified** `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`
  declares derecho, flood, drought, heat dome, hail, late frost, early freeze and blizzard
  with return-interval bands and impact bands, and
  `src/farmbench/engine/calibrated-weather.ts#DEFAULT_ENABLED_EXTREME_PACK` enables every
  declared id by default; `extremeEnabled(id, pack)` is a simple membership check.
- **source-verified** event probabilities in the events catalog are non-zero (hail 1-in-5,
  derecho ~1-in-17.5, blizzard 1-in-4), so each hazard is reachable in a 365-day run.
- **source-verified** `eventSeverityMagnitude` maps low/medium/high to 0.4/0.7/1 and applies
  compound amplification, so severity reaches damage math.

## Gaps

- The declared triggers are metadata, not live thresholds: `CALIBRATED_EXTREMES` strings
  such as "wind over 75 mph" are marked aspirational and are unreachable under the live
  generator (`aspirationalExtremeIds`). Live enforcement of July-only heat dome and a
  derecho wind band is opt-in via `liveHazardTriggersEnabled`.
- Hail's *intensity* for structural damage is the event severity band, not the swath
  intensity computed for fields.

## Fix

- `src/farmbench/engine/events.ts#createEventSystem`: feed the field-level hail intensity
  into structure damage when the event is hail (see [03-hail-swath](03-hail-swath.md)).
