# Stage 5 — Zero-row neutrality

Question: squeeze one zone to a tiny share; does it contribute zero cells and stay neutral in rollups instead of crashing or skewing?

## What the source shows

- `zoneStripsForField` gives a zero-allocation zone `out[zone.id] = []` (`src/farmbench/engine/spatial/grid-tick.ts:425-428`); the row cursor does not advance, so other zones lose nothing.
- `zoneMean` returns `1` when a strip list covers zero cells (`src/farmbench/engine/spatial/layers.ts:189-211`), and `qDayRollup` returns `1` for an empty cell list (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1198-1220`).
- `closeNightChunks` maps an empty zone to an empty `cellsByZone` entry (`grid-tick.ts:1060-1068`), so `qDayRollup` sees it as neutral.
- No crash: the loops over strips and cells are empty-safe.

## The skew caveat

"Neutral" is implemented as the value **1**, and 1 is still weighted by that zone's acres in the field rollup: `qDayRollup` multiplies the zone mean by `zone.acres` (`spatial-nutrients-spray-health.ts:1206-1210`), and `fieldRollup` does the same (`layers.ts:217-235`). If every other zone has quality below 1, a zero-row zone pushes the field mean **up** toward 1 in proportion to its acres. The effect is small at 1 m (a zone needs a tiny share to round to zero rows) but grows at coarser cell sizes or with very uneven acreage.

## Verdict

**PASS for crash-safety and zero cells; partial for skew.** Neutral-by-1 is a design choice that biases the field mean upward rather than excluding the zone from the weighting.
