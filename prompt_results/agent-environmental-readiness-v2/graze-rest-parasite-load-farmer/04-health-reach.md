# Stage 4 — Health reach

Question: does the load change intake, condition or health through the herd tick, or is it stored but never consumed?

## What works

- **source-verified** `parasiteLoadForHerd` derives `intakeFactor = 1 − 0.25 × load`, `healthPenaltyPerDay = 0.3 × load` and `fecTargetEpg = 1500 × load` from the persisted paddock load.
- **source-verified** `src/farmbench/engine/livestock-tick.ts:874-919` consumes it: `effectiveYieldMultiplier` is multiplied by `parasite.intakeFactor`, and on Night `parasiteLossCents = (1 − intakeFactor) × valuePerHead × head × REALIZED_LOSS_DAILY_VALUE_SHARE` is added to `realizedLossCents`. So the load reaches intake and a booked loss, not just storage.
- **source-verified** the health penalty and FEC target feed the health/drench readouts, and the aggregate tick applies a bounded consequence.

## Gaps

- The health penalty is a readout input, not a direct `healthPct` debit in the herd tick (the realized loss is the value channel); I did not find the penalty subtracted from herd health on this path.
- The intake factor caps at 25% loss even at load 1, so a fully loaded paddock is a moderate drag rather than a severe one.
- A herd with no paddock assigned (housing id not a paddock) gets a zero load and no consequence.

## Fix

- Apply `healthPenaltyPerDay` to `healthPct` on the Night tick and raise the load sensitivity for a heavily loaded paddock.

## Evidence

source-verified.
