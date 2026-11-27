# Stage 7 — Live caller

## Question

Find the live caller of the strip builder; do Night close and zone means actually consume these strips, and which named helpers have no caller?

## Intended contract (docs)

`lat.md/spatial-realism.md#Parallel determinism and caching` (lines 19–23) says the rollup cache memoizes zone means and `markRollupDirty` invalidates them. `lat.md/engine-support.md#Zones and spatial readers` (lines 49–53) presents zone fan-out and spatial readers as the connective tissue to reports. `lat.md/spatial-internals.md#Coverage masks` (lines 37–41) says coverage masks prove which cells a pass worked. `lat.md/design-decisions.md#Evidence over claims` demands a live caller, not just a published helper.

## Live chains found

| Helper | Live caller chain | Consumes strips? |
|---|---|---|
| `zoneStripsForField` (`grid-tick.ts:245`) | `applyGridTickToState:673` → `closeNightChunks:541` → call at 564; and `getGridStatus` (`observability.ts:450`) → `liveGridSummary:412` → call at 429 | built at both sites |
| strip → cell walk | `closeNightChunks:571-583` pushes `row*cols+col` into `zoneCells`, cached by `${zone.id}:${zone.acres}` signature (558–560, 584–587) | yes |
| `qDayRollup` (`spatial-nutrients-spray-health.ts:1147`) | `closeNightChunks:652` → result stored into `GridFieldStats.qDayByZone/fieldQDay` at `applyGridTickToState:737-750` | yes, diagnostics only |
| `hashCells` (`grid.ts:274`) | `ensureFieldGrid:329`, `refreshChecksum:362`, `io.ts#snapshotGrid:73` / `#restoreGrid:124`; q-day form only in uncached `io.ts#benchNightClose:209` | alloc layers only (stage 6) |
| `zoneMean` (`layers.ts:185`) | `rollup-cache.ts#cachedZoneMean:126` ← `liveGridSummary:433` ← `get_grid_status` | yes, crashes on empty strips (stage 5) |

## What works

- Night close genuinely consumes the strips: `sp12-night.ts` at seed 1 with a 70/30 corn field reached a Night tick with `dirtyClosed: 2` and produced per-zone `qDayByZone {Z-70:0, Z-30:0}` and `nutrientQByZone {Z-70:1, Z-30:1}`. The geometry is not purely test-only at the module level — it is walked on a real `--seed 1` tick.
- Zone-index caching is implemented and keyed by a zone signature (`grid-tick.ts:558-587`), so repeated Nights do not re-walk strips.

## What is broken or missing for an AI agent

- **The rollup terminates in diagnostics.** `lastGridTickStats` (`grid-tick.ts:162-168`) is documented as "tests + bench harness; never persisted." Repo-wide grep finds no production caller — only `tests/unit/engine/grid-tick-wiring.test.ts`, `tests/unit/engine/realism-materialization.test.ts`, and other audit probe scripts. No work order, ledger entry, NAV line, or observation consumes `qDayByZone`, so zone means cannot change a decision in a real season.
- **`headlandAcres` (`field-zones.ts:49`) has no production caller** (only `tests/unit/engine/field-zones.test.ts`), and `cachedFieldRollup` (`rollup-cache.ts:136`) has none either (only `tests/unit/parallel-rollup-cache.test.ts`). Both are published seams described in the docs but absent from the live chain.
- **`benchNightClose` (`io.ts:179`) has no caller at all**, so the q-day digest it computes never runs (stage 6).
- **The cache key is incomplete.** `zoneKey` (`grid-tick.ts:558-560`) encodes only `zone.id:zone.acres`; strips also depend on `fieldAcres` and `grid.rows/cols` (`zoneStripsForField:257-263`). If geometry inputs change for an allocated field, the cached cell list is stale. Latent rather than observed on a fixed seed (cellM and acres are stable per field), but it is a real seam.

## Fix

1. Persist `qDayByZone`/`fieldQDay` into a field-level realism seam and have `buildObservation` plus one settlement path read it (or explicitly document them as advisory in `lat.md/spatial-realism.md#Grid truth`).
2. Call `headlandAcres` from `zoneStripsForField` (stage 4) and either wire or remove `cachedFieldRollup` and `benchNightClose`.
3. Extend `zoneKey` with `fieldAcres`, `grid.rows`, `grid.cols`, and `cellM` (`grid-tick.ts:558-560`) so a geometry change invalidates the cached cell indices.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:541-664`, `#zoneStripsForField:245`, `#lastGridTickStats:162-168`, `#applyGridTickToState:673-750`; `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean:112`, `#cachedFieldRollup:136`; `src/farmbench/engine/spatial/io.ts#benchNightClose:179`; `src/farmbench/engine/field-zones.ts#headlandAcres:49`; probe `sp12-night.out`.
