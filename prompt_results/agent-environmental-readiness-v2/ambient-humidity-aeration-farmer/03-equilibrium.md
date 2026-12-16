# Stage 3 — Equilibrium

Question: does weather move grain moisture toward equilibrium?

## What works

- **source-verified** `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct(airTemperatureC,
  relativeHumidityPct)` is a bounded psychrometric approximation:
  `4 + RH × 0.18 + (20 − airTemp) × 0.02`, validating air temperature −40..60 and RH 0..100.
- **source-verified** `aeratedMoisturePct(current, equilibrium, hours, exchangeRate)` is
  `EMC + (current − EMC) × exp(−k × hours)`, so moisture relaxes monotonically toward the weather equilibrium and can rise (rewetting) as well as fall.
- **source-verified** `aerateGrainLot` caps hours at `AERATION_MAX_AIRFLOW_HOURS_PER_CALL` and the exchange rate at `AERATION_EXCHANGE_RATE_PER_HOUR` (engine-owned), so a caller cannot dry a bin in one cheap call.

## Gaps

- The EMC formula is linear in RH and temperature with no crop-specific sorption isotherm; different grains have very different EMC at the same air conditions.
- Aeration can *wet* grain when ambient RH is high; nothing warns or refuses that, even though it raises spoilage risk.

## Fix

- Use the crop's catalog equilibrium moisture band (grain-handling profile) instead of one linear formula, and add a warning/refusal when the projected moisture rises above the lot's current value.
