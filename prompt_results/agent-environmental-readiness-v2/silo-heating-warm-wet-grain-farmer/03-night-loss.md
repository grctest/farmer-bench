# Stage 3 — Night loss

Question: does `siloHeatingLossBu` debit bushels once per affected night rather than only emitting a risk alert?

## What works

- **source-verified** `src/farmbench/engine/market-system.ts:654-701` computes `heating` from the shared predicate, calls `siloHeatingLossBu(lot.quantity, 1, SILO_HEATING_LOSS_RATE_PER_DAY, prepMultiplier)`, subtracts the bushels from the lot quantity, reduces lot value, and emits one `SILO_HEATING` notice carrying `realizedLossCents` and `enablingTool: 'manage_storage'`.
- **source-verified** `SILO_HEATING_LOSS_RATE_PER_DAY` is 0.002 (0.2%/night) and `siloHeatingLossBu` delegates to `grainQualityDecayBu`, shared with the storage decay ledger, so the shrink book agrees.
- **source-verified** the pass runs each Night, so a persistent condition loses bushels every night (compounding), not once.

## Gaps

- The predicate's temperature is `lot.grainTemperatureC ?? PROVISIONAL_WARM_GRAIN_TEMP_C` - a 25 °C assumption. A dry cool bin with no probe is treated as warm, so the loss can fire on unrecorded temperature (the prompt's "[High]" caveat).
- The loss rate is flat regardless of how far the lot is above the gate.
- The `silo_heating` event itself is not registered in the events catalog (see [05](05-profit.md)); the loss is deterministic, so the event is redundant but the disagreement risk the prompt worries about is avoided by the shared constants.

## Fix

- Read the bin temperature from aeration metadata/weather (or refuse to price the loss without one), and scale the rate by the exceedance.

## Evidence

**source-verified** (market-system block, constants, helper); the 25 °C provisional constant is **committed-artifact** (documented as `provisional_assumption`).
