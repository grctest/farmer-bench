# Stage 7 — Spatial health

Question: does the committed zone change spatial health as documented, once only?

## Verdict

**Works with a coarse-cache caveat.** The committed zone writes per-zone field scalars once (the
health inputs rollups read) and bumps the memo cache once per advance pass; per-cell raster health
is advanced by the grid tick, not by the zone commit. This matches the design docs. The cache
invalidation is correct but unnecessarily broad.

## What works (source-verified)

- Health-scalar writers (once per zone, guarded by the commit bit):
  `zone-commit.ts#applyProportionalFieldEffect`: `residueKgHa`, `weedSeedbank`,
  `phosphorusStratification`, `soil.ph` (till, `:114–157`), `residueKgHa` (mulch/roll,
  `:158–177`), `weedSeedbank` (weed, `:178–185`), `stoneLoad`/`residueKgHa` final-zone only
  (`:186–205`). D/E zone health uses `crop-zone-commit.ts#applyZoneDECommit` with
  worked-fraction-capped kernels (`coverageCappedRate` in
  `spatial-nutrients-spray-health.ts:488`, used at `:540, :820, :1031`).
- Memo bump once per pass: `scheduler/index.ts:1182` calls
  `spatial/parallel/rollup-cache.ts#notifyZoneCommits(committedZones)` with the number of zones
  committed in that advance; `rollup-cache.ts:210–214` returns early for count `<= 0` and otherwise
  marks every live rollup cache dirty with reason `zone-commits:<count>`. This is memo-only — no
  engine state or hash change (`lat.md/spatial-realism.md#Parallel determinism and caching`,
  lines 31–38).
- Per-cell spatial health is advanced independently and correctly:
  `agronomy.ts:2261` calls `spatial/grid-tick.ts#applyGridTickToState` at the tail of the agronomy
  system, with `GRID_TICKS_PER_YEAR = 1460` and Night as a real fourth slice
  (`lat.md/spatial-realism.md#Grid truth`, lines 21–24). `qDayForCell`/`qDayRollup`
  (`spatial-nutrients-spray-health.ts:1169`, `:69` in docs) aggregate cell quality; zone commits
  do not mean-dilute partial coverage.
- `safetyIncidentRate` and `roadClosureDecision` are documented non/health seams unrelated to
  zone commit (`lat.md/engine-support.md#Zone commits and spatial health` line 83); the latter is a
  recorded non-decision (`closed: false`), so it imposes no constraint — noted for completeness,
  not a zone-commit defect.

## Gap (finding F4)

- `notifyZoneCommits` takes only a count, so it cannot invalidate selectively: it drops every live
  world-scoped rollup cache, not just the committed field/zone scopes. Correct (memo-only) but
  wasteful, and the reason string loses the committed zone ids that would make diagnostics precise.

## Fix

- Change `notifyZoneCommits(committedZoneCount: number)` to accept
  `{ fieldId?: string; zoneIds: readonly string[] }` (or at least `readonly string[]`), and have
  `markRollupDirty` target only the affected scopes; keep the existing wholesale bump as a
  fallback for `world-*` caches. Update the single caller at `scheduler/index.ts:1182`.

## Design-doc anchors

- `lat.md/engine-support.md#Zone commits and spatial health` (lines 77–83): "Zone commits bump the
  memo cache while `applyGridTickToState` advances the grid."
- `lat.md/spatial-realism.md#Parallel determinism and caching` (lines 31–38):
  `notifyZoneCommits` bumps live caches on a real zone commit, memo-only.
- `lat.md/spatial-internals.md#Cell nutrient and spray health` (lines 63–69): overloads never
  mean-dilute partial coverage; `coverageCappedRate` prevents double concentration.
