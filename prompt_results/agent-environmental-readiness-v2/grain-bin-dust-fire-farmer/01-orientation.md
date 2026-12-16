# Stage 1 — Orientation

Question: does the agent see bin moisture, temperature, dust-fire score and spoilage state?

## What works

- **source-verified** `get_storage_status` publishes per-lot moisture, recorded grain
  temperature (or a labelled provisional assumption), wet-holding hours, storage quality and
  the heating/co-storage risk indexes; `get_bin_safety_status`
  (`src/farmbench/tools/registry/infrastructure.ts`) reports the current entry gates and
  per-lot denial reasons.
- **source-verified** `binDustFireRisk(lot, grainTemperatureC, relativeHumidityPct, context)`
  is derived from lot state, and the storage slice surfaces `siloHeatingRisk` lots in the
  observation.
- **source-verified** `effectiveGradeForLot` and the sale lots expose the smoke/sample grade
  that a bin hazard will produce.

## Gaps

- The dust-fire score is not published per bin in the status tool; it is computed on entry (and in the heating path) rather than shown pre-entry.
- The relative humidity used is the caller/default value, not a persisted bin humidity.

## Fix

- `src/farmbench/tools/registry/storage.ts#storageToolEntries`: publish `binDustFireRisk`
  per grain bin using persisted lot moisture/temperature and the day's ambient humidity, so
  the agent can decide not to enter.
