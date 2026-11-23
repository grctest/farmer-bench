# Stage 5 — Zero-row neutrality

## Question

Squeeze one zone to a tiny share: does it contribute zero cells and stay neutral in rollups instead of crashing or skewing?

## Intended contract (docs)

`zoneStripsForField` docblock (`grid-tick.ts:242-243): "A zone squeezed to zero rows contributes no cells (neutral in roll-ups)." `spatial-nutrients-spray-health.ts#qDayRollup:1141-1146` says "Empty inputs default to 1 (no quality penalty)." `lat.md/engine-support.md#Zones and spatial readers` (lines 49–53) presents these as reliable readers for reports. `lat.md/spatial-internals.md#Cell kernels` says zero-GDD fallbacks keep cell-level means from breaking legacy behavior.

## What works

- For a tiny **non-last** zone the builder does return `[]`: `sp12-strips.ts` case `0.1/99.9` produced `Z1: 0 rows, 0 cells`, with the other zone covering all 10,000 cells and zero overlap.
- `qDayRollup` does default an empty zone's own mean to 1 (`sp12-rollup.out`: `byZone.B = 1`), so the per-zone entry does not become NaN or zero.

## What is broken or missing for an AI agent

- **A zero-row zone crashes the observability tool.** `zoneMean` (`src/farmbench/engine/spatial/layers.ts#zoneMean:185-209`) throws `RangeError('zone covers no grid cells')` when no in-range cell exists (lines 205–207). Its only live caller is `cachedZoneMean` (`rollup-cache.ts:112-129`, line 126), which `liveGridSummary` invokes for every zone with `strips[zone.id] ?? []` (`observability.ts:430-441`). With a 0.1%-acre first zone at seed 1, `sp12-night.ts` and `sp12-dispatcher.ts` both recorded `get_grid_status → ok:false, code: HARNESS_ERROR, message:"zone covers no grid cells"` after `end_phase`. A harness fault fails an attempt rather than being a domain rejection, so a legal squeezed-zone field breaks the run's tooling.
- **A tiny last zone is the opposite of neutral:** `50/0.001` gave it 5,000 cells (stage 3), so it is neither zero-row nor neutral.
- **The field mean is skewed, not neutral.** `qDayRollup:1163-1165` still adds `emptyMean(1) * zoneAcres` to the numerator and `zoneAcres` to the denominator. Probe: zone A quality 0.5 @ 90 ac, empty zone B @ 10 ac → `field: 0.55`, skew +0.05 vs the 0.5 that a truly neutral treatment would report. A squeezed zone pulls every field mean toward 1.

## Fix

1. Make `zoneMean` return `1` when `count === 0` (matching `qDayRollup`), or guard `liveGridSummary` to skip empty strips and report `coveredCells: 0`; never let an empty legal zone become `HARNESS_ERROR`.
2. In `qDayRollup`, exclude zero-cell zones from the acres-weighted field denominator (weight only zones with cells) so an empty zone cannot move `field`.
3. Apply stage 3's share-based last-zone rows so a squeezed last zone actually produces `[]`.
4. Add seed-1 tests for `zoneMean([])`, `qDayRollup` with an empty zone, and `get_grid_status` on a squeezed-zone field asserting `coveredCells: 0` and no harness fault.

## Evidence citations

`src/farmbench/engine/spatial/layers.ts#zoneMean:185-209`, `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean:112-129`, `src/farmbench/tools/registry/observability.ts#liveGridSummary:430-441`, `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1147-1171`, `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:258-266`; probes `sp12-strips.out`, `sp12-dispatcher.out`, `sp12-night.out`, `sp12-rollup.out`.
