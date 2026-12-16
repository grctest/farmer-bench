# Stage 1 - Orientation

## What works (source-verified)

- `get_bee_treatment_guard` publishes the treatment/withdrawal state; `get_apiary_quality` publishes mite load, health, queen status and winter risk; observation alerts include low water and dearth notices.
- Mite load is persisted 0..1 with invariants (0..1), and the treatment window is on the colony (`miteTreatment`, `honeyWithdrawalUntilTick`).
- Daily weather and day-of-year are available for season reasoning.

## Gaps for an agent

- The seasonal mite factor is not shown: the agent sees `miteLevel` but not today's growth multiplier or the projected threshold day (the prompt's caveat: `predictedThresholdDay` is still null) (Medium).
- The alert threshold is season-insensitive, so the same mite load alerts in January and July (Low).

## Fix

Publish `varroaSeasonFactor`, expected daily growth and `predictedThresholdDay` in the apiary read, and scale the alert by season.

## Verdict

**Exposed and functional**.
