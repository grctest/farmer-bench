# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see coverage masks, zone acreage and setback geometry before requesting a half-field pass?

## What works

- **source-verified** zone reads publish acres, yield potential, pest/disease levels, prescriptions,
  grid geometry (`cellM`, cells) and progress (`get_zone_detail`, observability.ts:1290-1370).
- **source-verified** the work-order coverage view publishes `doneAcres`, `doneRuns`,
  `zoneProgress` and the mask cap note (`work-orders.ts:1389-1408`; `registry/scheduler.ts:1149`).
- **source-verified** spray legality context prefers persisted sensitive-distance facts
  (`tools/work-order-planning.ts#sprayLegalContextWithBuffer`), so setback distances are state-derived when present.

## Gaps

- Setback geometry (distance to water/well/house, buffer width) is not in the zone view; only the resulting breach flag appears after the fact (`setbackBreach` on the manure record).
- The per-zone cell listing mislabels all field cells as the requested zone (see the burn-threshold audit F1), so the mask the agent sees is not the zone's real mask.

## Fix

- Add `setbacks: { waterM, wellM, houseM, bufferM }` and the zone column slice to `get_zone_detail`, and fix the cell listing.
