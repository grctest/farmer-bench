# Stage 4 — Placement and relocation

Question: can the agent move hives to a safer site, and at what cost?

## What works

- **source-verified** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesReposition`
  writes `siteKind: site` into the apiary seam (`targetSeam`), charges
  `repositionCost({colonies: 1, distanceKm, labourRateCentsPerHour})` to
  `professional_fees`/`cash`, applies `hiveMoveStress` (health loss for an unbriefed or
  daylight night move), and emits a `HIVE_MOVE_STRESS` notice through
  `withHiveMoveStressNotice`.
- **source-verified** `src/farmbench/engine/apiary-quality.ts#repositionCost` is
  `max(0.5, colonies × 0.15 + km × 0.2)` hours at 1,800 c/h default, so a move has a real,
  bounded cash cost.
- **source-verified** `src/farmbench/engine/bees.ts#hiveMoveStress` returns
  `UNPLANNED_HIVE_MOVE_HEALTH_LOSS` with no plan and `DAYLIGHT_NIGHT_MOVE_HEALTH_LOSS` for a
  planned night move worked in daylight.

## What is broken or missing

- **source-verified** `manageBeesPlace` (same file, lines 91-293) writes `placement`,
  `placementFactor`, `placementConfigured` and `geographyBasis` but **never writes
  `siteKind`** into the seam. If a seam already exists from a briefing or an earlier
  reposition, the colony's siting keeps the old `siteKind` after a new `place`; if none
  exists, `assessHiveSiting` is never reached and the placement hazard is silently zero.
  This is the prompt's stated remaining caveat and it reproduces directly in the handler.
- **source-verified** `place` refuses a colony once `placementConfigured === true`, so the
  only way to change a bad site is `reposition` (which is fine but must be discoverable).
- The move plan (`state.hiveMovePlans`) is optional and consumed on use; there is no
  planner tool that creates one in the same call, so an agent must first run
  `plan_move` (routed through `registry-apiary-upkeep.ts#planHiveMove`).

## Fix

- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace`:
  include `siteKind: site` in the seam upsert (create the seam when absent), exactly as
  `manageBeesReposition` already does.
- Add an apiary alert when a colony is placed at a hazardous site without a seam, so the
  zero-hazard default cannot hide a bad placement.
