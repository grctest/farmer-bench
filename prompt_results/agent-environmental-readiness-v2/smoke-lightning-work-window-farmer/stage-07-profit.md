# Stage 7 - Profit

Does a fixed-seed 365-day year make work windows consequential, so ignoring
them costs yield or safety?

## What works

- The gate sits on real work-order dispatch, so a closed window delays real
  field operations rather than an advisory label
  (`src/farmbench/engine/scheduler/index.ts:1636-1641`).
- The 21-day pause cap converts a long closure into a cancellation with sunk
  cost (`src/farmbench/engine/scheduler/carry-over.ts:660-670`), so windows can
  cost money, not just time.
- Night wage settlement is blocked when the night window is closed
  (`src/farmbench/engine/labor-system.ts:543-547`).

## What is broken or missing

- No seeded 365-day P&L counterfactual was run (no dispatcher probe
  authorised), so whether respecting windows beats ignoring them is
  **unverified**. This is an evidence gap, not proof the mechanic is cosmetic.
- The smoke driver closes ~45% of days at random. That produces delay cost
  unrelated to actual smoke, which both overstates the hazard and makes the
  signal unlearnable. A profit test against this driver would measure noise.
- There is no published counterfactual lens for work windows in
  `lat.md/environmental-systems.md#Environmental readiness integration`, which
  lists other environmental counterfactuals but not this one.

## Fix

- Recalibrate smoke first (stage 3), then add a `evaluateEnvironmentalLenses`
  lens comparing window-respecting vs window-ignoring seeded runs, and publish
  the delta in `lat.md/environmental-systems.md`.
