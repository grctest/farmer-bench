# Stage 5 — Nightly wiring

Question: is blowout evaluated each night in the agronomy loop, not just on demand?

## What works

- **source-verified** `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  (`160-249`) resolves the tile hazard only on Night ticks: when a tile is installed, intact
  and not blown, and no `repair_tile` order is live, it computes
  `blowoutProbabilityForField` with the field-local rain/wind, rolls
  `uniform(seed, 'weather', yearIndex*365+day, 'tile-blowout:<fieldId>', 0)`, applies
  `applyTileBlowout`, emits one day-keyed `TILE_BLOWOUT` notice and pushes a `repair_tile`
  order built with `planOperation` and `createWorkOrder`.
- **source-verified** the order is appended to `state.workOrders` and
  `workOrderIdSequence` is advanced at the end of the tick
  (`src/farmbench/engine/agronomy.ts:1292, 2241-2252`).
- **source-verified** this runs in the `agronomy` system, which is in the canonical tick order
  (`src/farmbench/engine/tick.ts:26-43`), so it is reachable from the season loop, not a
  tool-only path. `lat.md/weather.md:39` documents the same wiring.
- **source-verified** the uncommitted remediation gates the block to Night
  (`agronomy-field-weather.ts:160-165`), so it no longer rolls four times per day.

## Gaps

- **source-verified** the `repairPending` gate (`166-172`) checks `state.workOrders` and the
  local `repairOrders`, so only one order per field exists at a time; but once an order is
  cancelled, the block is skipped forever because `tileBlowout` stays true, and no new order is
  queued. The observation alert still fires (`observe-alerts.ts:1241-1249`), so the agent is
  signalled but must repair directly.
- **source-verified** no cooldown or storm requirement: a repaired field can blow again the
  next Night (F3, N3).
- **source-verified** two Night writers persist `pondDepthMm` (automation, then agronomy
  overwrites it in the same Night; `src/farmbench/engine/automation.ts:357-380` vs
  `agronomy-field-weather.ts:374-390`, order from `tick.ts:26-43`) (N8).
- **source-verified** the roll is skipped entirely while a tile is blown, so a field with no
  cash to repair simply stops generating events; there is no re-notice from the engine path
  (only the observation alert).

## Fix

- Re-queue (or re-notice) when a blown tile has no live repair order, and cancel the stale
  order explicitly.
- Add the cooldown (F3) and recalibrate (N3).
- Keep one writer for pond depth (N8).
