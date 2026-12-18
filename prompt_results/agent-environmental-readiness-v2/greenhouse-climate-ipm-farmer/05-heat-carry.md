# Stage 5 — Heat carry

Question: do warm degree-hours reach crop quality on heat nights, and are forged mode or
humidity arguments ignored?

## What works

- **source-verified** the inside temperature is derived from mode and outside weather, never
  from a caller temperature: heat `max(outside, setpoint)`, vent `min(outside, setpoint)`,
  closed `outside + 3`, fault `outside + 3` (`greenhouse-climate.ts:468-476`).
- **source-verified** `degreeHours` is written as a per-night heat integral
  (`degreeHours: energy.paid ? max(0, inside − 10) : climate.degreeHours`,
  `greenhouse-climate.ts:507-510`). This resolves the previous "never reset" finding; the
  unit test `degree-hour pressure tracks the latest night, not the season` pins the intent
  (`tests/unit/engine/greenhouse-climate.test.ts:106-131`).
- **source-verified** `greenhouseSettlementDiseaseFactor`
  (`greenhouse-climate.ts:255-279`) adds `min(1, heatingLoad) × min(1, degreeHours / 600) ×
  0.25` to the humidity factor, and the result reaches crop quality as the `diseaseFactor`
  argument of `fieldPestQuality` (`src/farmbench/engine/agronomy.ts:1743-1750`, function at
  `:1021-1108`).
- **source-verified** forged arguments are refused, not trusted: an unknown mode is rejected
  and out-of-band setpoint/humidity are rejected (`greenhouse-climate.ts:170-195`). The
  previous report said "clamped"; the current code rejects them.

## Gaps

- **source-verified (Medium) the degree-hour scale was not recalibrated after the reset.**
  `DEGREE_HOUR_PRESSURE_SCALE` is 600 (`greenhouse-climate.ts:31`), sized for the old
  season-long accumulator. A per-night integral is at most about 30 degree-hours, so
  `degreePressure ≤ 0.05` and the heat-carry increment is at most 0.0125 (1.25% of the 0.25
  cap). `lat.md/crops.md#Greenhouse climate and IPM` still describes "accumulated warm
  degree-hours", which no longer matches the code.
- **source-verified (Low) heat carry is heat-mode only.** `heatingLoad` is
  `max(0, setpoint − outside) / 10` only when mode is `heat`
  (`greenhouse-climate.ts:269-270`), and closed mode is `outside + 3` (`:476`) with no solar
  gain, so a hot closed house accumulates degree-hours but adds no settlement pressure.
- **source-verified (Low) the energy factor is coarse.** Closed mode has no weather term
  (factor exactly 1, `:282-297`), heating demand uses the daily mean temperature
  (`:268`, `:291`) rather than the night minimum, and degree-hours use a fixed 10 °C base
  (`:509`) rather than the crop's base temperature.

## Fix

- Recalibrate `DEGREE_HOUR_PRESSURE_SCALE` to the per-night maximum (about 30), or keep a
  bounded multi-night accumulator with a documented decay; update
  `lat.md/crops.md#Greenhouse climate and IPM`.
- Add solar gain to the closed-mode inside temperature and apply heat carry whenever inside
  exceeds the crop base, not only in heat mode.
- Use `weather.tMinC` for heating demand and the stand's `baseTempC` for degree-hours.
