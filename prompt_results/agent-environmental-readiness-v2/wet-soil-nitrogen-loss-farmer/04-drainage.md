# Stage 4 - Drainage interaction

Does tile drainage change waterlogging and the timing of N loss?

## What works

- `dailyTileDrainageMm` removes `min(excess, effectiveCoefficient * hours/24)`
  (`src/farmbench/engine/tile-drainage.ts:206-221`), and
  `tileDrainageForSoilWater` derives the excess above the retention-adjusted
  field capacity (`tile-drainage.ts:229-245`). `source-verified`.
- The tile depth is fed into `updateSoilWithFlux`, where it lowers soil water
  before WFPS is used for the next process step, and the process ledger records
  a `DRAINAGE_NIGHT` notice once per field-night
  (`src/farmbench/engine/agronomy-field-weather.ts:312-351`).
  `source-verified`.
- Effective drainage honours condition, blowout, blocked outlet and controlled
  retention (`lat.md/land-water.md#Drainage`; `tile-drainage.ts`).
  `source-verified`.

## Gaps

- **Tile drainage is called without the quarter-day hours.** In the tick,
  `tileDrainageForSoilWater` is called without `hours`
  (`agronomy-field-weather.ts:312-320`), so it defaults to 24 and the full
  daily coefficient is available on each of four ticks - up to four times the
  design drainage per day. `dailyTileDrainageMm` already supports the hours
  argument (`tile-drainage.ts:206-220`); the caller just does not pass it.
  `source-verified`.
- Because drainage is the denominator driver for leaching and lowers WFPS for
  denitrification, this over-drainage changes the N-loss timing in both
  directions (less saturation loss, more leaching) by more than the calibrated
  design coefficient intends. `source-verified` structurally; magnitude
  `not re-probed`.

## Agent consequence

Installing tile has a much stronger, and different, N effect than the design
coefficient says. An agent comparing drained and undrained fields is not
comparing the modelled drainage rate.
