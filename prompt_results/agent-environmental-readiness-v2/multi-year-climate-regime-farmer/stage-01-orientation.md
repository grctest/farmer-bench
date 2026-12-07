# Stage 1 - Orientation

Does the agent see the current year's regime label and the catalog-backed
outlook?

## What works

- `get_climate` returns `regime` (the full persisted record: kind, severity,
  multipliers, start/end years), `history` (last 12), the matching catalog
  `definition`, and the last update stamp
  (`src/farmbench/tools/registry/advanced-systems.ts:2369-2388`).
- The observation weather view exposes the regime-derived wet state and
  climate kind, so the daily read reflects the regime
  (`src/farmbench/engine/observe-views.ts:1707-1717`).
- `get_field_status` carries climate regime severity where relevant
  (`src/farmbench/engine/observe-views.ts:2885`).

## What is broken or missing

- The tool is a pure read. There is no outlook for coming years even though
  `climateRegimeSequence` deterministically knows them, so the "multi-year"
  edge is only visible one active regime at a time.
- `get_climate`'s description says it "Returns an empty regime when the run is
  still in neutral year zero" (`advanced-systems.ts:2368`), but
  `advanceClimateState` gives year zero a real catalog-backed regime
  (`weather.ts:1188-1195`, `:1212-1225`). The description is stale and
  misleads the agent into expecting `null`.

## Fix

- Expose the deterministic next-N-year sequence from `climateRegimeSequence`
  in `get_climate` as `outlook`.
- Correct the tool description to say year zero already has a regime.
