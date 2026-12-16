# Stage 5 — Wear

Question: is cold-season wear genuinely doubled rather than flat?

## What works

- **source-verified** `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` is exported as
  4, and `createMachinerySystem` sets `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER : 0.5)
  × (1 + fuelQualityUpliftPct(machine))` before calling `applyMachineWear(machine, {hours,
  wearFactor, weather})`.
- **source-verified** `applyMachineWear` lowers condition and recomputes resale, so the
  extra wear is priced in NAV and in later repair quotes.

## Gaps

- **source-verified** the non-freezing factor is 0.5, not 1, so the effective freezing-vs-normal
  ratio is 4 / 0.5 = **8×**, not the 4× the constant's name and the prompt note imply. Either
  the baseline 0.5 is intentional (wear is halved in warm weather) or the constant is
  mislabeled.
- Wear depends on the machine being in a work order (`isPowerUnit` plus a bound order); an
  idle machine left out in the cold takes only the separate cold-soak loss, not the wear
  multiplier.

## Fix

- `src/farmbench/engine/machinery-system.ts`: express the baseline as an explicit
  `WARM_WEAR_MULTIPLIER = 0.5` (or 1) and document the ratio; rename
  `COLD_WEAR_MULTIPLIER` to the actual relative factor if the intent is 4×.
