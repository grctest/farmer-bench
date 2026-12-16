# Stage 3 — Wet bin

Question: does the wet-bin spoilage rate apply per hour when a damp lot enters storage?

## What works

- **source-verified** `WET_BIN_SPOILAGE_RATE_PER_HOUR` is 0.001 and `wetBinSpoilageBu(quantity,
  hours, rate, prep)` compounds hourly; the Night path charges `wetBinNightHours(lot)` - the
  accumulated wet-holding hours, at most one day - once per Night, so the per-hour rate is
  applied to the hours actually held rather than a flat hour.
- **source-verified** bin prep (`BIN_PREP_MULTIPLIER_PREPPED`/`BAITED`) and bin mixing spread feed the multiplier, so the agent can reduce the loss by preparing the bin.
- **source-verified** aeration out of the wet window charges spoilage avoided and clears the wet clock when dry.

## Gaps

- The wet clock advances by every phase window but settles once per Night; a lot that enters and leaves the wet window within a day is still charged the accumulated hours at the Night rate.
- The rate is provisional and not registered in `PROVISIONAL_REGISTER`.

## Fix

- Register the wet-bin rate with a calibration band, and settle on the hours elapsed since the last settlement rather than the whole accumulated clock.
