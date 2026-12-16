# Stage 2 — Pressure

Question: does `potatoBlightPressure` derive pressure from seeded mild wet days and rotation memory?

## What works

- **source-verified** `potatoBlightPressure({tMinC, tMaxC, precipMm, stage, priorPotatoSeasons})` uses a 10–30 °C mean-temperature envelope peaking at 15–25 °C, moisture `min(1, precip/4)`, a stage canopy weight (flowering 1, grain fill 0.9, mature 0.45), and a rotation term `min(0.25, priorSeasons × 0.08)`, clamped 0..1.
- **source-verified** the agronomy call site uses field-local weather and suppresses precipitation under drought, and runs only at Night, so the pressure is a real daily environmental read.
- **source-verified** a prior potato season on the same field measurably raises pressure, so rotation memory is live.

## Gaps

- Moisture is one day's rain, not leaf wetness or humidity hours, even though late blight is a wet-canopy disease and the humidity model exists elsewhere.
- There is no temperature-driven incubation delay; pressure is instantaneous for the day.
- The rotation term is capped at 0.25 and adds even when the temperature/moisture product is zero (it is outside the product's parentheses? no - `(0.75 * temp * moisture + rotation) * canopy`, so rotation alone with canopy 1 still adds, correct).

## Fix

- Incorporate `relativeHumidityPct` and a multi-day wetness accumulator (leaf-wetness hours) into `moisture`, and add a bounded incubation state on the field.
