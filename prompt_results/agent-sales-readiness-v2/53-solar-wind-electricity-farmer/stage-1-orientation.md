# Stage 1 - Orientation

Question: does `buildObservation` surface energy capacity, contract terms and daily solar/radiation before conversion?

## What works

- `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts:424-560`) publishes the herd gate, flat-revenue flag, structure condition, settlement due day, digestate lots and the energy/digester state, with `enablingTool` hints (`settle_energy_contracts` on relevant rows).
- Weather is observable through the observation's weather block and `get_climate` (`src/farmbench/engine/observe.ts`; `lat.md/weather.md`), including solar radiation and wind.
- The conversion tool returns the quote (`acres`, `capitalCents`, `annualRevenueCents`, `paybackYears`, `decommissionLiabilityCents`, `navDeltaCents`) so the agent sees the economics before/at conversion (`diversified-enterprises.ts:168-206,780-800`).

## What is broken or missing

- Daily generation is not projected per site in observation; the agent must derive expected kWh itself from capacity, performance ratio and weather. `navDeltaCents` is a per-acre one-year projection, not a settlement forecast (FB-53-03).
- The settlement due-day gate is not visible because it does not exist (FB-53-01).

## Fix

Publish a per-site expected-kWh/price band (from `ENERGY_METER_PROFILES` and the catalog tariff) in `get_enterprise_status`, and a settlement due day.
