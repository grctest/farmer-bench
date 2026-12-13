# Findings and fixes

Severity-ranked findings for the greenhouse climate/IPM lens. All are source-verified against
current `src/`; none is a runtime claim (no run was executed). Counts: **Critical 0, High 1,
Medium 10, Low 4 (15)**.

## High

### G1 - Degree-hour accumulator never resets, saturating heat carry and sticky pressure

- Where: `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`
  (`degreeHours: climate.degreeHours + Math.max(0, inside - 10)`), consumed by
  `#greenhouseSettlementDiseaseFactor` and `#scoutGreenhouse` via
  `DEGREE_HOUR_PRESSURE_SCALE` (600).
- Why: the accumulator is monotone for the whole run with no reset or decay; `min(1, ...)`
  pins both pressures at 1 after ~600 degree-hours.
- Impact: after a few warm weeks every heat night pays the maximum +0.25 disease term and
  sticky counts run at their ceiling; summer heat raises winter disease, and the metric no
  longer reflects tonight.
- Fix: store a rolling/decayed value (e.g. `degreeHours × 0.5 + tonight`) or a per-night
  degree-hour value, and keep the scale constant.

## Medium

### G2 - Night energy fails open when cash is short
`chargeGreenhouseEnergy` returns the state unchanged when cash < energy, while the climate
still operates and humidity still drifts. Fix: refuse/fallback the mode, or accrue an unpaid
receivable; never operate free.

### G3 - Base structure energy charged on top of climate energy
`runNightAutomations` -> `advanceProtectedNight` charges `energyCentsPerNight` for every
structure, including climate-seamed ones; `advanceGreenhouseNight` then charges mode energy.
The fallback loop inside `advanceGreenhouseNight` skips climate fields, so the paths disagree.
Fix: skip climate-seamed structures in `advanceProtectedNight`, or document additivity and
remove the contradictory skip.

### G4 - Faulted controller bills full mode energy
A heater fault drops inside to `outside + 3` but `CLIMATE_ENERGY_CENTS.heat × factor` is still
charged. Fix: zero or discount the faulted mode's energy.

### G5 - Three different disease numbers
Status (`greenhouseDiseaseFactorForDay`), field observation (`greenhouseDiseaseFactor`) and
settlement (`greenhouseSettlementDiseaseFactor`) disagree and are unlabelled. Fix: publish the
settlement factor everywhere, or label each basis.

### G6 - Protected yield multiplier applies to the whole field
`protectedYieldFactor` returns the structure's multiplier for the entire field while
`coveredAcres` is 1 acre (`PROTECTED_STRUCTURES`, `protectedCoverAcres` display-only). Fix:
scale by covered share or restrict to covered zones.

### G7 - Beneficial releases priced on whole-field acres
`releaseBeneficials` charges `field.acres × costCentsPerAcre` (40 acres x 2,600 cents on a
40-acre field) although the structure covers 1 acre. Fix: charge protected acres in the
greenhouse path.

### G8 - Two persistence clocks for one release
The field release expires at `min(365, day + persistenceDays)` with no year index (winter-killed
at the boundary) while the greenhouse record lives 28 days by ordinal. Fix: one authority,
with a year index so a release can span the boundary.

### G9 - Status omits the energy rate and mould threshold
`manage_greenhouse status` shows no `CLIMATE_ENERGY_CENTS`, no weather-scaled nightly charge
and no `MOLD_HUMIDITY_THRESHOLD`. Fix: add them to the field rows.

### G10 - Weather reads bypass regime and microclimate
`advanceGreenhouseNight`, `greenhouseDiseaseFactorForDay`,
`greenhouseSettlementDiseaseFactor` and `greenhouseEnergyFactorForDay` all call
`dailyWeather(seed, day)` instead of `weatherForRunDay`/`weatherForField`. Fix: thread
`state.climate`, the published weather seed and the field id.

### G11 - No paired climate/IPM counterfactual lens
`COUNTERFACTUAL_LENSES` has no greenhouse lens. Fix: add a careful-vs-control pair.

## Low

### L1 - Defaults overwrite tuned settings
`manage_greenhouse action=climate` defaults `setpointC` 18 and `targetHumidityPct` 70 on every
call. Fix: only pass when supplied.

### L2 - Fault lasts 8 nights
`untilDay = ordinal + 7` with an inclusive bound; the docs say seven days. Fix: offset by
`GREENHOUSE_FAULT_DURATION_DAYS - 1` or use an exclusive bound.

### L3 - Scouting free and on the `imagery` stream when cash is short
`scoutGreenhouse` updates the count with cost 0 when the fee cannot be charged, and draws on
the shared `imagery` stream. Fix: refuse when unpaid; add a `greenhouse` stream.

### L4 - Non-actionable alerts and stale status fault
Humidity and scouting-due alerts carry no `enablingTool`; status prints `fault` verbatim after
expiry instead of `activeFault`. Fix: add enabling tools and use the ordinal-bounded read.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 1 | G1 |
| Medium | 10 | G2-G11 |
| Low | 4 | L1-L4 |
