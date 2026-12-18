# Stage 5 — Zero-row neutrality

**Question (prompt §3.5).** Squeeze one zone to a tiny share: does it contribute zero cells and stay
neutral in rollups instead of crashing or skewing?

## What works (source-verified)

- `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` handles a zero-row zone without
  crashing: with `weightTotal > 0` but `exact[i] < 1`, `allocation[i] = 0` and the zone's output is
  `[]` (`:680–684`). It also handles `weightTotal <= 0` (all zones zero) by setting
  `usableRows = 0` and returning all `[]` (`:650–659`, `:681–684`); no division by zero occurs
  because `exact` is guarded by `weightTotal > 0`.
- `src/farmbench/engine/spatial/layers.ts#zoneMean` returns `1` when a strip list yields no cells
  (`:257–270`, empty case at `:269`). `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup`
  sets a zone mean of `1` for `cells.length === 0` (`:1213–1218`) — the documented neutral value
  (`lat.md/spatial-realism.md#Parallel determinism and caching` :37,
  `lat.md/spatial-internals.md#Cell nutrient and spray health` :69).
- `closeNightChunks` also defaults the nutrient mean to `1` for an empty zone cell list
  (`grid-tick.ts#closeNightChunks` :1483–1487), and its per-zone `qDayByZone` carries the neutral
  `1` into `state.gridQuality` (`grid-tick.ts` :1733–1740). No crash, no `NaN`.

## What is broken / missing for the agent

- A squeezed zone that got **zero rows but positive acres** still contributes `1 × zoneAcres` to
  the field mean in `qDayRollup` (`:1219–1225`): the field mean is diluted toward the neutral 1,
  which is optimistic relative to genuinely poor worked zones. Per-zone means are neutral (correct),
  but the field mean is not strictly "neutral with respect to removed cells" — it reweights by
  configured acres that have no cells. This is the documented design ("defaulting empty inputs to 1"),
  so it is ranked Low; the prompt's suspected seam ("silently drops from rollups") does **not**
  occur — the zone is present and neutral, not dropped.
- There is no agent-facing notice when a positive-acre zone receives zero rows, so an agent cannot
  tell whether a neutral `zoneMoistureMm`/`qDayByZone` value means "no cells" or "healthy cells".

## How to fix

Either weight `qDayRollup`'s field mean by covered rows/cells (and keep zone acres only for
scoring), or add an explicit `zeroRowZones` list to `liveGridSummary` (and to the Night stats)
so a squeezed zone is distinguishable from a healthy one. No change to `zoneMean`/empty `[]`
behaviour is needed.

**Docs:** `lat.md/spatial-realism.md#Parallel determinism and caching` (:37),
`lat.md/spatial-internals.md#Cell nutrient and spray health` (:69).
**Runtime:** not re-probed.
