# Stage 3 — Blowout

Question: does a blowout actually reduce drainage capacity?

## What works

- **source-verified** `src/farmbench/engine/tile-drainage.ts#applyTileBlowout`
  (`573-589`) sets `tileBlowout: true`, clears the blocked outlet, multiplies
  `tileCondition` by 0.6, multiplies `waterwayCondition` by 0.7 (floor 0.2), and returns the
  engine-derived `tileBlowoutRepairCostCents` (8% of the installed per-acre cost, `559-570`).
- **source-verified** `#effectiveDrainageCoefficientMmPerDay` (`185-203`) applies a 0.15
  blowout multiplier on top of condition, blocked outlet, controlled retention and the
  infrastructure service derate, so a blown run really drains far less.
- **source-verified** the Night agronomy roll applies the blowout to the field, emits a
  single `TILE_BLOWOUT` notice and queues a `repair_tile` work order
  (`agronomy-field-weather.ts:160-249`); `lat.md/weather.md:39` documents the same wiring.
- **source-verified** `#drainageTrafficabilityGain` (`369-381`) collapses from 0.25 toward
  0.0375 when blown, so field reopening is also degraded.

## Gaps

- **source-verified** no cooldown: after a repair the next Night can blow the same field again
  (F3), and the per-night probability makes that near-certain over a year (N3).
- **source-verified** the waterway cut is currently inert because `waterwayFraction` is
  always 0 (N1); the degraded `waterwayCondition` is never restored (F1).
- **source-verified** the same-tick yield factor still reads the pre-blowout `field.drainage`
  (`src/farmbench/engine/agronomy.ts:1817-1828`) even though the blowout was applied earlier
  in the tick, so the stress penalty lags one tick. Minor.
- **source-verified** the blowout state is only a condition multiplier plus a boolean; there
  is no separate "outlet destroyed" or partial-run state, so all blowouts cost the same.
- **source-verified** a blowout does not write a persisted runoff stamp (`tile_blowout` source
  is never used, N10).

## Fix

- Add a persisted cooldown/`lastBlowoutDay` (F3) and recalibrate the nightly odds (N3).
- Initialise a real waterway fraction and restore it on repair (N1, F1).
- Use the local `drainage` value for the same-tick waterlogging factor.
