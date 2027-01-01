# Stage 2 — Warm the cache

**Question:** read a zone mean through the cached entry point; does it miss
once and then hit at the current version?

## What the design says

- `lat.md/spatial-realism.md#Parallel determinism and caching`: `cachedZoneMean`
  and `cachedFieldRollup` are keyed by cache scope, field, zone, layer and dirty
  version; a miss recomputes `zoneMean` once and stores it.
- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean` doc
  comment: "Scouting / soil-test / observation readers must call this (never
  `zoneMean` directly) once the grid tick is wired."

## What the code does

- `zoneKeyFor` composes `[scope, gridKey, zoneId, layer, stripKey, v<version>]`
  so a hit is only possible at the same version/geometry
  (`rollup-cache.ts` lines 128-164).
- The sole live caller of `cachedZoneMean` is
  `src/farmbench/tools/registry/grid.ts#liveGridSummary` (line 73), which reads
  `moistureMm` per zone for `get_grid_status.liveGrid.zoneMoistureMm`.
- No observation/scouting/soil-test reader calls it; `fieldMean` is used
  directly in `src/_elysia/app/src/sessions/observation.ts#layerMeansFor`, but
  that is a field-wide mean, not a zone mean.

## Evidence — probe 2 (`probes/probe-02-cache-coherence.seed1.out`)

- Fresh `cachedZoneMean(cache, grid, 'moistureMm', 'Z-01', strips)`:
  first call `120` with `misses: 1, hits: 0, entries: 1`; second call `120`
  with `hits: 1, misses: 1, entries: 1`.
- Probe 3 (live dispatcher): after day 1, `get_grid_status` had allocated the
  grid; warming `Z-01` moisture returned `138.226` twice with
  `version 4, entries 1, hits 1, misses 1, bumps 4`.

## Verdict for this stage

**Working as a memo; narrow reach.** The cache misses once and hits on the
same version, and the key scopes geometry/version correctly. However it is only
reachable through `get_grid_status` moisture means — the audience the doc names
does not exist.

## Fix

- If the intent is that scouting / zone observation read cached zone means, add
  a cached zone-quality reader (e.g. `cachedZoneMean` over a `qDay` layer or
  `cachedFieldRollup` over `qDayByZone`) and call it from the zone readers.
- Otherwise update the doc comment on `cachedZoneMean` and
  `lat.md/spatial-realism.md#Parallel determinism and caching` to state the
  actual consumer (`get_grid_status.zoneMoistureMm`).

## Implementation status (2027-01-01)

**Fixed.** Added `cachedZoneQDayMean` (same version-scoped key space) and
`cachedFieldRollup` consumers in `tools/registry/grid.ts`, corrected the
`cachedZoneMean` doc comment, and updated the `lat.md` caching section to
describe the observability consumers and the cache-independent engine/NAV
path (F1, F5). Evidence: probe 2 + `rollup-cache-coherence.test.ts`
("cached q_day zone means").
