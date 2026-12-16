# Stage 4 - Colony poisoning

## What works (source-verified)

- In `updateColony` (bees.ts lines 1205-1257) a fresh, uncoordinated drift exposure during an active spray order rolls the catalog `spray_drift_exposure_probability`; on exposure the colony takes `spray_drift_health_loss_points` and the apiary records `lastDriftExposureOrdinal`.
- Placement `spray_adjacent` adds a siting hazard (`0.15 * driftExposure`), and siting quality `assessHiveSiting` can add more.
- The exposure is deduped per colony per day, and coherent hives (no active order) take none.
- Honey gain falls with colony health, so poisoning reaches honey.

## Gaps for an agent

- The exposure roll and health loss are not explained per colony after the fact beyond a summary notice (Low).
- Colony death from spray is possible through health, but the apiary does not mark a cause (Low).

## Verdict

**Functional**: bloom-adjacent spray really damages colonies and honey gain.
