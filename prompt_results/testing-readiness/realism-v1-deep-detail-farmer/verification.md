# Verification: realism_v1 deep detail

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. **Runtime: not re-probed.** No tests, check chain, provider or lat CLI
were run, and no dispatcher probe was authorized.

## What was verified (source-verified)

- `resolveSpatialConfig` validates cell size and defaults to 1 m zones+grid
  (`run-config.ts:119-131`).
- `resolveRunConfig` hardcodes `rulesetId: 'realism_v1'` and
  `livestock.detail: 'individual'` (`run-config.ts:241-243`), ignoring
  `selection.livestockDetail`.
- `resolveLivestockDetail` exists but has no caller in `src`.
- `parseRulesetId`, `STANDARD_SPATIAL`, `REALISM_SPATIAL` do not exist in `src`.
- `CANONICAL_SYSTEM_ORDER` and `runTick` enforce set and order
  (`engine/tick.ts:33-50,87,127`).
- Work-order masks cap at 100k cells / 512 runs with legacy fallback
  (`scheduler/work-orders.ts:875,877,1257,1268`) and validate coverage
  (`:1379`).
- Zone commit factor composes proportionally
  (`scheduler/zone-commit.ts:43,99`).
- Livestock caps are 2,500 / 250 / 50
  (`livestock-cohorts.ts:66,68,72`) with sentinel sampling above the cap.
- Grid snapshots persist and replay (`persistence/grid-snapshots.ts`,
  `persistence/snapshot-storage.ts:103`, `cli/commands/replay.ts:231`).
- `get_zone_detail` is in `observability.ts:1186`; `get_grid_status` is in
  `grid.ts:138`.

## What was not verified

- No live realism run, so no hash comparison between grid on/off, no replay of
  grid deltas, and no measured NAV within the ruleset.
- No evidence that zone commits numerically equal the legacy whole-field effect
  at runtime (only that the formula is implemented).
- No evidence of observation size bounding under a large individual herd.

## Queries used

- `grep` over `src/farmbench` for `parseRulesetId|REALISM_SPATIAL|STANDARD_SPATIAL|resolveLivestockDetail|CANONICAL_SYSTEM_ORDER|assertSameSystemSet|runTick`.
- `grep` for `WORK_ORDER_MASK_CELL_CAP|WORK_ORDER_MASK_RUN_CAP|assertCoverageInvariants|coverageGridForOrder|zoneFactor|applyProportionalFieldEffect`.
- `grep` for `ensureIndividuals|advanceAnimalsSeir|pedigreeInbreedingPct|expressEpd|FULL_INDIVIDUAL_TABLE_CAP|SENTINEL_SAMPLE_CAP|ANIMAL_PAGE_LIMIT|advanceHerdDetail`.
- `grep` for `get_zone_detail|get_grid_status|grid-snapshots`.
- Full reads of `engine/run-config.ts`, `engine/tick.ts`, `engine/facade.ts` (config section).

## Evidence summary

Realism mechanics are present and bounded. The configuration layer is the weak
point: livestock detail selection is dead, ruleset selection is hardcoded, and
several prompt symbols are stale.
