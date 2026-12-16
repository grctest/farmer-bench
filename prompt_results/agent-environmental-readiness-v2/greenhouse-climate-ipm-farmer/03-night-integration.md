# Stage 3 — Night integration

Question: does the Night pass blend outside relative humidity and allow drift past the 78% mould threshold?

## What works

- **source-verified** `advanceGreenhouseNight` sets
  `humidity = clamp(30, 98, current + (target − current) × 0.25 + (outsideRH − current) × exchange
  + (faulted ? 6 : 0))` with exchange 0.35 in vent mode and 0.12 otherwise, using
  `dailyWeather(seed, day).relativeHumidityPct`.
- **source-verified** `MOLD_HUMIDITY_THRESHOLD` is 78, and `greenhouseDiseaseFactor` raises pressure above it; a fault adds 6 points, so a stuck closed house can drift past the threshold.
- **source-verified** `greenhouseDiseaseFactorForDay(seed, day, climate)` applies the same weather blend for the read path, so the status and the settlement share one formula.

## Gaps

- The humidity is a single daily blend, not a phase-resolved balance of transpiration, ventilation and heating.
- There is no dehumidification action: a humid night can only be countered by venting (which is colder) or heat.

## Fix

- Add a `dehumidify` mode or a fan cost, and let the mode's exchange rate depend on wind (a windy night vents more).
