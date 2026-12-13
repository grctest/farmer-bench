# Verification

## Method

- Source-only audit of the named `lat.md` docs (`spatial-internals`, `engine-support`, `spatial-realism`, `scoring`, `simulation`, `design-decisions`, `tool-domains`, `tool-catalog`) and named source files.
- Caller tracing by workspace grep over `src/`, `scripts/`, `tests/` (`*.ts`).
- No dispatcher probe, `bun` run, app start, full test suite or live model provider, per `_rerun/RULES.md`. Runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder.

## Verified in source

- `qDayRollup` weights zone means by zone acres and defaults empty input to 1.
- `qDayRollup` is called by the Night close in `grid-tick.ts`.
- `zoneCropValues` is consumed by `scoreFarmRun` and applies `qDayByZone` per zone acre.
- `rollupZoneScalars` weights optional scalars by acres but is only read by `get_zones`.
- `qDayForCell` has no caller; `closeDayCell` is the live per-cell close.
- Rollup caches are memo-only and scoped per grid world.

## Not verified (needs runtime)

- A `--seed 1` NAV delta from changing one zone's `qDay`.
- Whether an uneven-zone field's field `qDay` matches the hand-computed acres-weighted mean.
- Cache hit/miss equality after a zone commit.

All are marked **not re-probed** in the documents.
