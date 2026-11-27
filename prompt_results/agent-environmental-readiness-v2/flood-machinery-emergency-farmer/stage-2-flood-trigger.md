# Stage 2 — Flood trigger

**Question:** do `CALIBRATED_EXTREMES` and `EVENT_MAGNITUDES` make floodwater rise with weather?

## What works

- The weather generator is live and calibrated: `dailyWeather` uses `gammaPrecipMm` with wet/dry Markov state (`src/farmbench/engine/weather.ts:340-353`), rain is capped at 150 mm/day (`weather.ts:180`), and `weatherForRunDay` adds convective wind gusts on ≥20 mm days (`:1490-1501`). Extreme packs are enabled by default (`calibrated-weather.ts#DEFAULT_ENABLED_EXTREME_PACK:369-371`).
- `rollEvents` calculates a per-tick probability from the catalog's `annual_probability` (`src/farmbench/engine/events.ts:246-285`), so heavy rain years can get a flood via an elevated `shockFrequencyMultiplier` (used by the `flood_response` driver, `lifecycle-drivers.ts:708-712`).
- `eventSeverityMagnitude` (`events.ts:88-97`) produces a bounded 0..1 severity including compound amplification, and the live flood damage path consumes it (`events.ts:554-558`).

## What is broken / missing for an agent

- **Flood is still decoupled from rain.** There is no floodwater/inundation state; `createEventSystem` triggers `flood` from `definition.annual_probability` (`events.ts:248-253,274-285`) regardless of that day's precipitation. `gammaPrecipMm` is never used to decide inundation (F-48-01).
- `CALIBRATED_EXTREMES.major_flood` severity bands (`lowlandYieldLoss: [1,1]`, `zeroTrafficabilityDays: [14,21]`, `calibrated-weather.ts:295-303`) have no live consumer. `extremeEnabled` is used only for heat-dome arming (`events.ts:183-193`) and a tool display flag (`tools/registry/events.ts:118`); `extremeSeverityMidpoint` is defined (`calibrated-weather.ts:382-394`) but never called in `src/`.
- `EVENT_MAGNITUDES.flood` and `eventMagnitude` (`src/farmbench/engine/events-breadth.ts:15,57`) have no production callers — the live severity uses the fixed low/medium/high mapping (`events.ts:80-96`), not the magnitude band (F-48-02).

## How to fix

Add a bounded 48-hour rain accumulator on the `weather` stream; trigger/scale flood onset from it using `extremeAnnualProbability('major_flood')` and `extremeSeverityMidpoint('major_flood', ...)`. Replace `eventSeverityMagnitude` for flood with `eventMagnitude('flood', severity)` so the published band prices damage. Add a seed-1 assertion that a flood-producing rain spell occurs and yields a magnitude-consistent loss.

**Docs:** `lat.md/events-markets.md#Events`, `#Event magnitude and breadth`; `lat.md/weather.md#Climate regimes`.
