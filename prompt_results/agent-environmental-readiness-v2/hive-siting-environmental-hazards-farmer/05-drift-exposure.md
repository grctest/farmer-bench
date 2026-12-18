# Stage 5 — Drift exposure

Question: does drift actually poison colonies at a bad site?

## What works

- **source-verified** `src/farmbench/engine/weather.ts#driftDepositionFactor` (`:1650-1682`)
  is real geometry: zero inside the buffer or at zero distance, `cos²` of the bearing
  difference (zero at crosswind), linear distance decay (default 2 km) and a wind term
  `0.4 + 0.6 × min(1, wind/12)`. `driftSetbackDistanceM` widens the buffer by
  `max(0, wind - 5) × 6` m (`:1685-1696`).
- **source-verified** `src/farmbench/engine/bees.ts#beeDriftExposureFactor` (`:203-262`)
  is placement-dependent: `BEE_DRIFT_STANDOFF_M` is 1,200 m for `yard`, 450 m for
  `near_bloom` and 90 m for `spray_adjacent` (`:196-200`), and the function adds a seeded
  ±30° jitter on the `apiary` stream, computes the setback and multiplies deposition by
  severity. This confirms the prompt's "site-dependent drift" claim.
- **source-verified** in `createApiarySystem` the drift health loss only fires when a spray
  order is active/just completed, the colony was not hit that day, it was not coordinated
  through a pollinator notice, and a seeded uniform draw is under
  `spray_drift_exposure_probability` (`:1212-1231`); it then subtracts
  `spray_drift_health_loss_points` and can file a beekeeper fallout (`:1232-1241`).
  Catalog values are 0.1 and 5 (`apiary.json:29-30`).

## What is broken or missing

- **source-verified (carried F3)** two drift authorities remain: the preview in
  `get_apiary_quality` and the observation is `driftExposureForPlacement` (proximity to the
  nearest neighbour, `apiary-quality.ts:866-873`; `foundation.ts:888-891`;
  `observe-views.ts:4358-4361`), while the settled roll uses `beeDriftExposureFactor`
  (geometry + wind + jitter). `ApiaryState.driftExposureFactor` is persisted at
  `bees.ts:1536` but `get_apiary_quality` ignores it. A preview can promise low drift while
  the roll settles high.
- **source-verified** the drift probability is rolled once per **phase**, not per day: the
  day guard `lastDriftExposureOrdinal !== currentDayOrdinal` is only latched inside the
  successful branch (`bees.ts:1210-1230`), and the draw coordinates include `phase`
  (`src/farmbench/core/rng.ts:110-123`). Every tick system runs four times per day
  (`src/farmbench/engine/tick.ts:83-120`, apiary registered at
  `src/farmbench/engine/systems.ts:185-187`), so while a spray order stays active the daily
  exposure probability is `1 - 0.9^4 ≈ 34%`, not the catalog's 10%.
- **source-verified** coordination is checked against `targetFieldId = seam?.fieldId ??
  sprayFieldId` (`bees.ts:1191-1196`). If hives are linked to field A and the sprayer works
  field B, a pollinator notice filed for B does not count, although B is the field producing
  the drift. The crop-operations path checks the sprayed order's field
  (`src/farmbench/engine/crop-operations.ts:1072-1080`).
- **source-verified** a permanently adjacent sprayer route with no active spray order costs
  only the flat siting hazard, never drift (`bees.ts:1196-1198`: exposure is 0 without
  `sprayFieldId`).

## Fix

- Delete `HiveSitingAssessment.driftExposureFactor`/`driftExposureForPlacement` and document
  geometry as the only drift authority, or make the roll consume the siting factor
  (`bees.ts:1196-1208`). Publish the settled `entry.driftExposureFactor` in
  `get_apiary_quality`.
- Latch `lastDriftExposureOrdinal = currentDayOrdinal` on every attempt, or draw once per
  colony-day and persist the result; add a unit test that four phases give the same daily
  exposure as one.
- Check coordination against `sprayFieldId` (fall back to the seam field only when no spray
  order exists).
