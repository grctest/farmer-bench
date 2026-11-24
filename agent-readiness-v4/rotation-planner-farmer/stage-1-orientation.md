# Stage 1 — Orientation (rotation planner, v4)

Raw field history is visible; the derived rotation readouts the persona needs are not.

**Works.** `get_field_status` (`src/farmbench/tools/registry/observability.ts:91,171`) returns the raw `fieldHistory` sequence; `readiness.fields` in `buildObservation` (`src/farmbench/engine/observe.ts:169,648`) carries field state. Core planning reads work on seed 1 (F-11 FIXED).

**Still broken (F-03).** No tool or observation field exposes `rotationAcceptance`, `rotationDiversityIndex`, `yearsSinceHistoryCrop` or `ROTATION_INTERVAL_YEARS`. The helpers at `src/farmbench/engine/field-history.ts:66,120,32` have no tool/observation caller, and `check_rotation` (`tools/registry/housing.ts:590`) is pasture rotation, not crop rotation. The agent must compute sequence quality out of band.
