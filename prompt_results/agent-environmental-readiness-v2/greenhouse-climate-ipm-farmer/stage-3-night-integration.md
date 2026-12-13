# Stage 3 - Night integration

Does the Night pass blend outside relative humidity and allow drift past the 78% mould
threshold?

## Public surface

- `src/farmbench/engine/labor-system.ts#runNightDomainPasses` ->
  `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` (shared by owner-only
  and hired-labour farms).
- Downstream: `src/farmbench/engine/transplants.ts#advanceTransplantNight`,
  `src/farmbench/engine/agronomy.ts` (settlement).

## What the design docs promise

`lat.md/crops.md#Greenhouse climate and IPM`: each night the seam integrates outside weather,
drifts humidity and charges mode-scaled energy; above 78% disease pressure rises by up to 1.0,
reduced by 0.15 per active beneficial release (cap 0.5); a controller fault hits 0.4% of
seam-nights, lasts seven days and costs 2,500 cents to service.

## Source trace

- `humidity = clamp(humidity + (target - humidity) × 0.25 + (outsideRH - humidity) × exchange
  + (faulted ? 6 : 0), 30, 98)`, `exchange` 0.35 venting / 0.12 otherwise.
- `inside = faulted ? outside + 3 : mode heat ? max(outside, setpoint) : vent ? min(outside,
  setpoint) : outside + 3`.
- `degreeHours = degreeHours + max(0, inside - 10)` - a monotone accumulator (see stage 5).
- Fault: a seeded draw on `machinery.breakdown` at 0.004/night, kind heater/vent/sensor,
  `untilDay = ordinal + 7`; service clears it for 2,500 cents; an unrepaired expiry posts a
  1,500-cent residual.
- Releases: `activeGreenhouseBeneficialReleases` filters dated records by ordinal and writes
  the active count back; the 28-day persistence is `GREENHOUSE_BENEFICIAL_PERSISTENCE_DAYS`.
- Transplants: `advanceTransplantNight` reads the updated climate and lowers batch health by
  `(greenhouseDiseaseFactorForDay - 1) × TRANSPLANT_DISEASE_HEALTH_LOSS_PER_PRESSURE`, or
  recovers health when pressure clears.

## What works

- Outside RH is genuinely blended into inside humidity, and the 30-98 clamp permits drift
  well past the 78% threshold (e.g. closed mode with outside RH 95 converges high).
- The mould threshold drives disease pressure through `greenhouseDiseaseFactor`, reduced by
  active releases.
- Faults are seeded, bounded, repairable and leave a residual cost; releases expire; nursery
  batch health consumes the same climate.
- The Night pass runs for owner-only farms.

## What is broken or missing for an AI agent

1. **Degree-hours never reset (High).** `degreeHours` accumulates every night for the whole
   run; neither `advanceGreenhouseNight` nor any tool resets or decays it. Both the settlement
   heat term (`greenhouseSettlementDiseaseFactor`) and sticky-card pressure
   (`scoutGreenhouse`) divide by `DEGREE_HOUR_PRESSURE_SCALE` (600) and clamp to 1, so after
   the first ~600 degree-hours (a few warm weeks) the pressure is permanently 1. Summer heat
   then raises winter disease and sticky counts, and a mild heat night pays the same as a
   severe one.
2. **Outside weather is not regime-aware or field-local (Medium).** `advanceGreenhouseNight`
   uses `dailyWeather(seed, clock.day)`; the persisted climate regime and the greenhouse
   site's microclimate (`lat.md/weather.md#Field weather`) are never read, unlike the rest of
   the weather-dependent settlement.
3. **Fault duration is 8 nights (Low).** `untilDay = ordinal + 7` and `activeFault` keeps the
   fault while `ordinal <= untilDay`, so it is active on the set day plus seven more; the docs
   say seven days.
4. **Humidity alerts are not actionable (Low).** `greenhouseAlerts` emits the high-humidity
   alert with no `enablingTool` (the fix is `manage_greenhouse action=climate` with venting)
   and the scouting-due alert with none.

## How to fix

- Reset or decay `degreeHours` per day (e.g. `degreeHours × 0.5 + tonight` or store a rolling
  window) so the pressure reflects the current night; keep the scale constant.
- Use `weatherForRunDay({seed: state.runConfig?.weatherSeed ?? seed, climate: state.climate,
  yearIndex, day})` and `weatherForField` with the field id.
- Set `untilDay = ordinal + GREENHOUSE_FAULT_DURATION_DAYS - 1` or use an exclusive bound.
- Add enabling tools to the humidity and scouting alerts.
