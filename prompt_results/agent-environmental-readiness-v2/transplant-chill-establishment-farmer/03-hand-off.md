# Stage 3 — Hand-off

Question: does `useTransplantBatch` consume one plug batch once and set the field population from the persisted factor?

## What works

- **source-verified** `useTransplantBatch` validates the batch window, the field (occupied or energy use refused), and the crop profile, then removes exactly the one batch id from `transplants.batches` and writes `transplantBonusPct` (establishment bonus × 100 × effective factor, rounded) and `transplantHealthPct` onto the field.
- **source-verified** the field bonus is `max(existing, new)`, and the planting completion consumes and clears both fields (`crop-completion.ts:1204-1205`), so the bonus is spent once.
- **source-verified** the invariants bound `transplantBonusPct` to [0, 0.05], so an oversized bonus fails validation rather than minting yield.

## Gaps

- The hand-off sets a bonus and health, not a population directly; the population effect happens later in planting settlement (stage 4). An agent reading the hand-off result sees no population number.
- Because the write is `max`, a stale high bonus from a previous, warmer attempt cannot be lowered by a cold transplant.
- `costCents` is 0: the hand-off itself is free, so a chilled transplant's only penalty is the reduced bonus.

## Fix

- Return the projected population/quality effect in the hand-off result, and replace `max` with the latest attempt's factor (keyed by batch).

## Evidence

source-verified.
