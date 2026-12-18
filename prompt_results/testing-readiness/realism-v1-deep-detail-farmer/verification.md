# Verification log - realism_v1 deep-detail farmer

## Probes executed

1. Direct engine probe (scratch `probe-realism.ts`, run from `/workspace/farmer-bench` with `bun`):
   - `SPATIAL_DEFAULTS`, `resolveSpatialConfig` with 1/5/10/2/0/-1/7.5, `resolveLivestockDetail` with herd/cohort/individual/bogus.
   - `CANONICAL_SYSTEM_ORDER`, `standardSystemNames()`, `assertSameSystemSet` with a subset, an extra system and the exact set.
   - `zoneFactor` composition for legacy 0.5/0.6/0.8/0.9/1.2 over zone fractions 0.2/0.3/0.5.
   - Two `createRun` calls at seed 1 and one at seed 2, comparing `stateHash`.
   - Livestock cap constants and the opening `runConfig`/`gridRef`/zone count.
2. Play CLI probes (`bun src/farmbench/cli.ts play --seed 1 --commands ...`):
   - `get_grid_status` before and after one phase.
   - `get_zone_detail {zoneId:'Z-01'}` and `{zoneId:'Z-99'}`.
   - `get_management_zones`.

## Verified by reading source only (runtime not re-probed)

- `advanceStoredCropQuality`-style ordinal aging is not part of this prompt; here: grid snapshot persistence/restore, `ensureIndividuals` sentinel behavior, `advanceAnimalsSeir`, `expressEpd`, paged herd observation, reserved-kernel and polygon-coverage flags' live callers, and the coverage-mask cap arithmetic.

## Not executed

- No full-year or multi-year scored run.
- No `bun test`, coverage, golden, `check` chain or benchmark script (the live-tick performance figure is quoted from `lat.md`, not re-measured).
- No live model provider.
- No SQLite store round-trip for grid snapshots.
