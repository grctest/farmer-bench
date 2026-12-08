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

## Enhancement pass

Re-verified by direct file reads against the current tree:

- `run-config.ts`: `SPATIAL_DEFAULTS` `:89-93`, `resolveSpatialConfig`
  `:119-131` (validates 1/5/10), `resolveLivestockDetail` `:135-147` (only
  definition; no caller), `resolveRunConfig` `:210` with `rulesetId:
  'realism_v1'` `:241` and `livestock: { detail: 'individual' }` `:243`,
  `applyRunConfigToState` `:413`.
- `facade.ts`: `CreateRunOptions extends RunConfigSelection` `:96`,
  `createRun` forwards `livestockDetail` `:154-156`, `mergeRunConfig` `:231`,
  `assertStateInvariants` `:218`.
- `tick.ts`: `CANONICAL_SYSTEM_ORDER` `:33-50` (16 slots), `runTick` `:87`,
  clock advance `:102-105`, `validateSystemOrder` `:97,144`,
  `assertSameSystemSet` `:127-141`, invariant re-run `:116-118`.
- `work-orders.ts`: caps `:875,877`, `coverageGridForOrder` `:911`, cell-cap
  `null` `:957`, run/cell fallbacks `:1257,1268`, `assertCoverageInvariants`
  `:1379`, encode-time call `:1292`; invariant-hub call
  `engine/state/invariants.ts:168`.
- `zone-commit.ts`: `zoneFactor` `:43`, `applyProportionalFieldEffect` `:99`.
- Livestock: `ensureIndividuals` `livestock-cohorts.ts:233`, SEIR `:537`,
  `expressEpd` `:1014`, caps `:66,68,72`, sentinel `:266-270`;
  `advanceHerdDetail` `livestock-detail-tick.ts:221`; herd-mode skip
  `livestock-tick.ts:1865-1876`; `pedigreeInbreedingPct`
  `livestock-genetics.ts:467`.
- Persistence: `persistGridSnapshots` `snapshot-storage.ts:104`, replay reads
  `cli/commands/replay.ts:231,355`, `getGridStatus`
  `persistence/grid-snapshots.ts:160-161`.

Corrected: none of the four findings. Stale references recorded: the
`ANIMAL_PAGE_LIMIT` citation is now `tools/registry/foundation.ts:288,1056`
(was `:259,1027`); the stage doc was updated. `resolveRunConfig`'s
`zonesEnabled/gridEnabled` flags: the live gate `gridTickEnabled`
(`spatial/grid-tick.ts:328-332`) keys on field data, so the flags' runtime
effect remains unproven.

Not re-verified: any runtime hash comparison (grid on/off), replay of grid
deltas, NAV comparability, or observation-size bounding under a large herd.

Queries used: `resolveLivestockDetail|parseRulesetId|STANDARD_SPATIAL|REALISM_SPATIAL|SPATIAL_DEFAULTS|resolveSpatialConfig`;
`livestockDetail`; `FULL_INDIVIDUAL_TABLE_CAP|SENTINEL_SAMPLE_CAP|ANIMAL_PAGE_LIMIT`;
`ensureIndividuals`; `persistGridSnapshots`; `advanceHerdDetail`;
`WORK_ORDER_MASK_CELL_CAP|WORK_ORDER_MASK_RUN_CAP|assertCoverageInvariants|coverageGridForOrder|zoneFactor|applyProportionalFieldEffect`;
`mixedRulesetRejection`.

Evidence-class summary: all enhancement evidence is source-verified with
file:line. No committed-artifact or runtime-probed evidence was added. Runtime
not re-probed.
