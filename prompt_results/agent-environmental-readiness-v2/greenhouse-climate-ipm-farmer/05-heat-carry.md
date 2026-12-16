# Stage 5 — Heat carry

Question: do warm degree-hours reach crop quality on heat nights, and are forged mode or humidity arguments ignored?

## What works

- **source-verified** `degreeHours` accumulates `max(0, inside − 10)` each Night and
  `greenhouseSettlementDiseaseFactor` adds `min(1, heatingLoad) × min(1, degreeHours / 600) ×
  0.25` to the humidity factor, so warm nights carry bounded extra pressure into crop quality.
- **source-verified** the inside temperature is derived from the mode and the outside weather (heat uses `max(outside, setpoint)`, vent `min(...)`, closed `outside + 3`, fault `outside + 3`), not from a caller temperature.
- **source-verified** `setGreenhouseClimate` validates the mode against a closed set and clamps the setpoint/humidity, so a forged mode string is refused and an out-of-band humidity is clamped.

## Gaps

- The heat term applies only in heat mode with `heatingLoad > 0`; a hot closed greenhouse (solar gain) accumulates degree-hours but adds no settlement pressure.
- `degreeHours` is never reset between seasons, so it grows monotonically and saturates at the 600 scale permanently once reached.

## Fix

- Reset `degreeHours` at the crop-year boundary (or decay it daily) and include solar gain in the closed-mode inside temperature so heat carry is symmetric across modes.
