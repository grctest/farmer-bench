# Stage 3 - Equilibrium: does weather move grain moisture toward equilibrium?

## What works (source-verified)

- `aerationEquilibriumMoisturePct(airTemperatureC, relativeHumidityPct)` returns
  `clamp(4 + RH*0.18 + (20 - T)*0.02, 4, 35)` - a real function of ambient air
  (`src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`).
- `aeratedMoisturePct` approaches that equilibrium exponentially:
  `eq + (current - eq) * exp(-exchangeRatePerHour * airflowHours)`
  (`src/farmbench/engine/drying.ts#aeratedMoisturePct`).
- The aeration handler really mutates the lot: moisture moves toward equilibrium, the exchange
  rate is engine-capped (`AERATION_EXCHANGE_RATE_PER_HOUR`), airflow is capped per call
  (`AERATION_MAX_AIRFLOW_HOURS_PER_CALL`), fan power is charged through the ledger, grade and
  value are repriced, and a lot dried to safe moisture loses its wet-holding clock
  (`src/farmbench/engine/drying.ts#aerateGrainLot`,
  `src/farmbench/tools/registry/storage.ts` aeration handler).
- Caller-supplied air temperature, humidity, grain temperature and exchange rate are ignored and
  echoed in `ignoredArgs` at the tool boundary.

## What is broken or missing

- **No crop-specific isotherm.** The equilibrium depends only on air T and RH; corn, soybean and
  wheat share one curve. Real EMC differs by grain, and the catalog's grain-handling profiles are
  not consulted here.
- **Aeration can wet grain.** If ambient equilibrium exceeds lot moisture (humid day), the same
  action raises moisture with no guard, refusal or warning - the fan cost is still charged and the
  lot becomes more spoilage-prone. Nothing tells the agent this is a bad-air decision.
- The engine function `aerateGrainLot` accepts caller air temperature/humidity and fan cost; today
  the only caller derives them, but the contract does not enforce weather truth for future callers.

## How to fix

1. Use per-crop EMC curves from `grain-handling.json` (or a published isotherm table).
2. Refuse or warn when `equilibrium > lot.moisturePct` (publish `wetting: true` and the projected moisture).
3. Move the air derivation into `aerateGrainLot` itself (or require a state-derived air record) so no caller can invent weather.
