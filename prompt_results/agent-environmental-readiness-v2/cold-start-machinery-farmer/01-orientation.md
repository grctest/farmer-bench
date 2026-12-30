# 01 — Orientation: can the agent see the cold-start state?

**Stage question:** does `get_machinery_status` expose machine condition, fuel and the
freezing-season state, and does the observation layer surface the same risk?

**Evidence classes:** `doc-verified` (`lat.md/machinery-labor.md`,
`lat.md/cli-and-operations.md`), `source-verified` (`src/farmbench/tools/registry/machinery.ts`,
`src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-alerts.ts`),
`runtime-probed` (seed 1, `probes/probe-cold-start.seed1.out` → `orientationDay1`,
`winterStatusDay300`, `observationBeforeNight`).

## What the docs promise

`lat.md/machinery-labor.md` (Machinery wear) says `machineGrounded` and
`coldStartFailureRisk` gate availability, and `lat.md/cli-and-operations.md` describes the
tool surface as a thin operator view over the same engine numbers. The observation layer is
supposed to publish the same gates with enabling tools.

## What works

`get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:645`) is a rich, live view.
On seed 1 it returned, per machine: `condition`, `engineHours`, `outOfService`,
`hoursUntilService`, `fuelTankL`, `fuelCapacityL`, `winterDiesel`, `inFuelRegime`,
`coldExposureApplicable`, `fuelReserveL`, `usableFuelL`, `lowFuelReserve`, `laidUp`,
`layUpYearIndex`, `layUpDay`, `sprayerLayUp`, `mudWorkHours`, `weatherWearDeltaPct`, plus
`freezing`, `freezingBasis` (`'temperature'`/`'calendar'`) and `coldStartRiskPct`
(`src/farmbench/tools/registry/machinery.ts:733-765`).

- `coldExposureApplicable` is `true` for every opening machine, so even tankless implements carry
  the freeze path.
- The status computes `freezing` and `coldStartRiskPct` from the same
  `isFreezingSeason` + `coldStartFailureRisk` / `sprayerWaterFreezeRisk` helpers the engine uses.
- Day 1 (seed 1): `freezing: false, freezingBasis: "temperature", coldStartRiskPct: 0,
  winterDiesel: false, fuelTankL: 70, condition: 65`.
- Day 300 (seed 1): `freezing: true, freezingBasis: "temperature", coldStartRiskPct: 25`.
- `get_observation` (`src/farmbench/engine/observe.ts:5509` → `projectInfrastructureView`,
  `src/farmbench/engine/observe-views.ts:3978`) exposes `infrastructure.machines[]` with
  `coldStartRiskPct`, `laidUp`, `freezing`, `condition`, `grounded`, `available`,
  `layUpStructureId` and an `enablingTool` of `repair_machine` when unavailable.

## What is broken or missing for an agent

1. **Two different cold-risk numbers for the same machine at the same instant.**
   `get_machinery_status` computed `coldStartRiskPct: 25` at day 300.
   `get_observation` returned `infrastructure.machines[i].coldStartRiskPct: 0` for every
   machine, and zero cold alerts. The observation view reads only the *persisted* stamp
   (`machine.coldStartRiskPct ?? 0`, `src/farmbench/engine/observe-views.ts:4004`), which is
   written only by a worked tick or the freezing Night pass. At freeze onset the persisted
   stamp is empty, so the agent's primary observation surface reports no risk.
   (`runtime-probed`)

2. **The cold-start alert only fires after damage.** `observe-alerts.ts:1962` raises
   `machine:cold_start:<id>` only when the persisted `coldStartRiskPct >= 25`. In the probe it
   fired only after the first freezing Night, for all 10 machines at once. There is no
   pre-freeze advisory that the calendar is about to freeze with summer diesel aboard.
   (`runtime-probed`)

3. **The observation `freezing` flag uses a different threshold.** `observe-views.ts:4006`
   computes `freezing` as `todayWeather.tMinC < 0`, while the machinery authority uses the
   mean temperature `< 2 °C` (`isFreezingSeason`, `src/farmbench/engine/machinery.ts:1595`).
   The same machine can show `freezing: true` in the observation and `freezing: false` in
   `get_machinery_status` (and vice versa). (`source-verified`)

4. **No pre-freeze countdown on the status.** `daysUntilFreezingSeason` exists
   (`src/farmbench/engine/machinery.ts:1603`) but is never published by
   `get_machinery_status`; the only place it appears is the `lay_up_machine` dry-run preview.
   The agent cannot read "N days until freeze" from its orientation tool. (`source-verified`)

5. **Temperature + calendar basis disagree on the same day.** Day 1 is inside the hard-coded
   calendar band (`day <= 45`), so `isFreezingSeason(1)` is `true` when no reading is given,
   but the status says `freezing: false` because the weather reading is 5.1 °C. See
   `02-freezing-detection.md`. (`runtime-probed`)

## Fixes

- Make `projectInfrastructureView` compute `coldStartRiskPct` through the same
  `coldStartFailureRisk` / `sprayerWaterFreezeRisk` helper (or persist the stamp at the first
  freezing Night *before* the observation is built) so `get_observation` and
  `get_machinery_status` cannot disagree.
- Align the observation `freezing` predicate with `isFreezingSeason(clock.day, meanTemp)`.
- Publish `daysUntilFreeze` and the freezing basis on `get_machinery_status`, and raise a
  once-per-year advisory `cold_start_prep` when the first temperature-freezing day is within
  ~14 days and any machine still carries summer diesel.
