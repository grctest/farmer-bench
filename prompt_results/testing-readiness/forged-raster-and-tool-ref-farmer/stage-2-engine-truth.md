# Stage 2 - Engine truth wins

Authority path: zone commits and sale/harvest pricing versus the observed grid
summary.

Design intent: [[lat.md/spatial-internals.md]] and
[[lat.md/scoring.md#Schema, observation and NAV]] - settlement reads persisted
grid truth; observation only projects it.

## Source verification

- Zone commits
  ([[src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion]],
  zone-commit.ts:66-97) read the work order, its zone acres and the field; the
  idempotent commit bit is stamped on the order and no observed summary is an
  input. `zoneFactor` (:43-46) composes per-zone effects to the legacy
  whole-field multiplier.
- Grid quality used by settlement comes from persisted state:
  [[src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor]]
  (grid-tick.ts:232-245) reads `state.gridQuality.fields[fieldId].qDay`, and is
  consumed by harvest completion
  ([[src/farmbench/engine/crop-completion-harvest.ts]],
  crop-completion-harvest.ts:427; [[src/farmbench/engine/crop-completion.ts]],
  crop-completion.ts:1412) and by observation views
  (observe-views.ts:2406).
- The raster itself is advanced only by
  [[src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState]]
  (grid-tick.ts:1130-...) from engine state and seeded draws - no tool argument
  reaches the layers.

## State effect (source-derived)

A forged summary cannot move `qDay`, a zone commit's proportional effect, or a
harvest price. The tool view and settlement read different objects: the view
reads the live world; settlement reads the closed `qDay` persisted in state.

## Verdict

Effective. Runtime not re-probed.
