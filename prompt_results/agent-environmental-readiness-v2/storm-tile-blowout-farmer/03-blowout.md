# Stage 3 — Blowout

Question: does a blowout actually reduce drainage capacity?

## What works

- **source-verified** `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` sets
  `tileBlowout: true`, clears the blocked outlet, cuts `tileCondition` to 60% of its value and
  `waterwayCondition` to 70% (floored at 0.2), and returns the engine-derived
  `tileBlowoutRepairCostCents`.
- **source-verified** `effectiveDrainageCoefficientMmPerDay` scales the design coefficient by
  condition, blocked outlet and the infrastructure service derate, so a blown tile really
  drains less.
- **source-verified** the agronomy loop emits a single `TILE_BLOWOUT` notice and queues a
  `repair_tile` work order built with `planOperation` and `createWorkOrder`.

## Gaps

- The blowout roll is on the `weather` RNG stream once per field per tick while a tile is
  installed, intact and unrepaired; with a high per-tick probability a field could blow out,
  be repaired, and blow out again the same season, with no cooldown.
- The capacity loss is a condition multiplier; there is no separate "outlet destroyed" state.

## Fix

- Add a `blowoutCooldownDays` after a repair so repeated blowouts need a new storm.
