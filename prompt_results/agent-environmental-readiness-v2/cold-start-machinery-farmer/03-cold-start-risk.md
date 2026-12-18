# Stage 3 — Cold-start risk

Question: does summer diesel in freezing weather create real failure risk?

## What works

- **source-verified** `coldStartFailureRisk(winterDiesel, freezing)` (`machinery.ts:1589-1595`)
  returns 0 when not freezing, 0 with winter diesel, and `COLD_START_UPSET_PCT` (0.25) otherwise.
- **source-verified** the risk is consumed by the real Night breakdown roll
  (`machinery-system.ts:367-373,423-437`), by the cold-soak loss
  (`machinery.ts:1615-1632` via `machinery-system.ts:2635-2659`) and by the binding gate: a machine
  with a tank, no winter diesel and a freezing field is refused with `COLD_START_REFUSED`
  (`machine-capability.ts:270-289`), shared by `activate_work_order` and scheduler dispatch
  (`scheduler/index.ts:1044,1221,1749`).
- **source-verified** tankless implements are covered by `sprayerWaterFreezeRisk(freezing)`
  (`machinery.ts:1604-1606`) when `winterExposureEligible` is set, and the opening fleet,
  `buy_machine` and `lease_machine` all stamp that flag (`scenario.ts:606`,
  `registry/machinery.ts:1173,1867`). So the old "cold risk excludes every tankless machine" claim
  is narrower in practice than it was.
- **source-verified** winter diesel zeros the risk and clears the persisted stamp
  (`machinery-logistics.ts:951-958`).

## Gaps

- **source-verified** the risk is flat: `coldStartFailureRisk` takes no temperature, so −1 °C and
  −25 °C are identical 0.25. (Previous finding F4 still present.)
- **source-verified** the risk is a tank-wide boolean. `refuel` with `source: 'pump'` and 1 valid
  litre sets `winterDiesel: true` for the whole tank (`machinery-logistics.ts:808-958`); the flag
  then zeroes start risk, halves cold-soak loss, and lifts the binding refusal until any yard fuel
  is drawn (yard draws set `winterDiesel` from the drawn lot's grade,
  `machinery-logistics.ts:1047-1073`). A ~140-cent top-up buys full winter protection.
- **source-verified** the uplift is rolled on every worked phase, not once per start: the roll is
  inside the per-tick machinery system and keyed by `(year, phase, 'machine', machineId)`
  (`machinery-system.ts:423-437`, `machinery.ts:446-463`). A machine working M/A/E rolls three
  independent 0.25-uplifted breakdowns per day (≈58% daily chance from cold alone), modelling a
  per-ignition event as continuous risk.
- **source-verified** `COLD_START_UPSET_PCT` is an uncalibrated literal with no entry in
  `calibration-registry.ts` and no rationale in its doc comment beyond "may wax".
- **source-verified** the binding refusal is tank-only (`machine-capability.ts:270-277`): a
  tankless implement or a machine with neither tank nor eligibility is never refused, and a machine
  with an empty tank is refused as `COLD_START_REFUSED` (before `FUEL_EMPTY`) even though its risk
  is really water freeze / no fuel. `COLD_START_REFUSED` also quotes a temperature for a non-field
  order from the calendar fallback, which is false for December (see stage 2).

## Fix

- `src/farmbench/engine/machinery.ts#coldStartFailureRisk`: add an optional `temperatureC` and scale
  from 0 at 2 °C to `COLD_START_UPSET_PCT` at −20 °C; pass the resolved temperature at every call.
- Gate the Night cold uplift on a once-per-machine-day stamp so one ignition event gets one roll;
  stamp and expose `lastColdStartRollDay`.
- Model the winter blend as a share (`winterDieselShare` 0..1) derived from litres drawn, not a
  boolean, and price a winter blend premium.
- Register calibration claims for `COLD_START_UPSET_PCT` and the temperature band in
  `calibration-registry.ts`.
