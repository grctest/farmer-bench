# Stage 3 — Cold-start risk

Question: does summer diesel in freezing weather create real failure risk?

## What works

- **source-verified** `coldStartFailureRisk(winterDiesel, freezing)` returns 0 when not
  freezing, 0 with winter diesel, and `COLD_START_UPSET_PCT` (0.25) otherwise. The constant is
  exported and documented.
- **source-verified** the risk is consumed in `machinery-system.ts` where it is handed to
  `machineBreakdownProbability` as `coldRisk`, and a separate `sprayerWaterFreezeRisk` covers
  implements with residual water but no tank (`winterExposureEligible`).
- **source-verified** the overnight cold-soak condition loss (`coldSoakConditionLoss`) scales
  with degrees below freezing and the same start risk.

## Gaps

- **source-verified** the cold-start branch runs only when `fuelTankL !== undefined &&
  fuelTankL > 0`; a machine with no fuel tank (or an empty tank) gets zero cold risk unless
  explicitly `winterExposureEligible`. The prompt's "[High] cold risk still excludes machines
  without a fuel tank" caveat is confirmed.
- 0.25 is a flat probability independent of how far below freezing it is; -1 °C and -25 °C
  are identical.
- Winter diesel is a boolean the agent sets (or that arrives with fuel), with no cost shown
  for switching/blending.

## Fix

- `src/farmbench/engine/machinery.ts#coldStartFailureRisk`: accept the temperature and scale
  within a published band (e.g. 0 at 0 °C to the cap at -20 °C), and extend the tank-less
  branch to all machines with residual fluids.
