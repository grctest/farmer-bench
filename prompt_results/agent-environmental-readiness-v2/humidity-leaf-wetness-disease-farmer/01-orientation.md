# Stage 1 - Orientation

## What works (source-verified)

- `get_field_status` publishes the stand's disease-related telemetry:
  `infectionPressure` and `leafWetnessHours` when pressure is positive
  (`src/farmbench/engine/agronomy.ts` lines 1980-1982), plus the pest profile
  disclosure with `provisional: true` when the profile is estimate/low
  (`src/farmbench/engine/observe-alerts.ts#pestProfileDisclosure`).
- Daily weather carries a computed relative humidity
  (`src/farmbench/engine/weather.ts#relativeHumidityForDay`) that is part of
  `DailyWeather` and the forecast.
- `get_climate` gives the regime; scouting history and the pest desk read from
  the same observation tail.

## Gaps for an agent

- The wetness/infection numbers appear only after the agronomy tick has already folded the pressure into quality; there is no pre-tick projection with an enabling tool (Medium; the prompt's High caveat about post-settlement derivation).
- The disease profile's leaf-wetness threshold and susceptible stages are not published in the field readout (Low).

## Verdict

**Exposed and functional** for state; the timing of the readout is late.
