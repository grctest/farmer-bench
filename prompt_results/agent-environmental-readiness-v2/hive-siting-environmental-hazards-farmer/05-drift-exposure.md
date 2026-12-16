# Stage 5 — Drift exposure

Question: does drift actually poison colonies at a bad site?

## What works

- **source-verified** `src/farmbench/engine/weather.ts#driftDepositionFactor` is real
  geometry: it takes source/target `FieldLocation`s, wind speed and direction, and the label
  buffer; it returns 0 inside the buffer or with zero distance, tapers with `cos²` of the
  bearing difference (crosswind gives zero), decays with distance (default 2 km), and grows
  with wind up to 12 m/s.
- **source-verified** `src/farmbench/engine/bees.ts#beeDriftExposureFactor` builds a
  downwind standoff target from the spray field's location, adds a seeded ±30° jitter on the
  `apiary` stream, computes `driftSetbackDistanceM({baseBufferM: 30, windMs})` and multiplies
  deposition by event severity.
- **source-verified** in `createApiarySystem`, drift health loss is applied only when there
  is an active spray order, the colony has not already been hit that day
  (`lastDriftExposureOrdinal`), it was not coordinated through `pollinatorNoticeActive`, and
  a seeded `uniform` roll falls under `spray_drift_exposure_probability`. It then subtracts
  `spray_drift_health_loss_points` and can file beekeeper fallout.

## What is broken or missing

- **source-verified** `assessHiveSiting(...).driftExposureFactor` is published (and the
  `driftExposureForPlacement` helper duplicates the same proximity formula for
  `get_apiary_quality`) but the drift roll never reads it; the roll recomputes exposure from
  placement + geometry. Two drift authorities exist, so a siting preview can disagree with
  the settled roll.
- **source-verified** `driftExposure` in the colony tick is zero unless a spray order is
  active on a field; a permanently adjacent sprayer route with no spray order costs only the
  flat siting hazard, not drift.
- The apiary jitter and probability draws are seeded, so the outcome is replayable
  (**source-verified** via the `uniform(seed, 'apiary', ...)` coordinate).

## Fix

- `src/farmbench/engine/bees.ts#beeDriftExposureFactor`: consume the siting assessment's
  `driftExposureFactor` (or delete it and keep one authority), so the preview and the roll
  share one formula.
- Persist the last computed drift exposure on the colony (the `lastDriftExposureOrdinal`
  field already exists) and publish it on `get_apiary_quality` so the agent can see which
  day's spray hit which hive.
