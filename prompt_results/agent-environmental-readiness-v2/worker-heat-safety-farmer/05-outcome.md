# Stage 5 — Outcome over a fixed-seed hot week

**Question (prompt §3.5):** Does a fixed-seed hot week show an incident, a cash and
owner-workload delta, and are forged certification or PPE flags rejected?

## Setup

- Seed `"1"`, clock fast-forwarded to day 145 morning (`state.clock.day = 145`,
  `ticks = 576`) and then driven through the real dispatcher
  (`createSession` + `invokeTool`) for days 145–151 with `advance_one_day`.
- Farm prepared via tools: `hire_worker W-1` (operator, skill 0.9),
  `set_worker_schedule shiftHours 12`, `manage_workforce action=certify
  equipment_training` (6,000 c), `manage_workforce action=specialty machine_operator`,
  `buy_ppe gloves` (1,200 c), `configure_machine row_crop_tractor_150 +
  chisel_plow_12ft`.
- Probe: `probes/probe-hot-week.seed1.ts` → `.out`.

## Result (seed "1", days 145–151)

| Day | tMax °C | heat factor | `get_safety_status` heat | `get_worker_exposure` heat | order/activation | injuries |
|---|---|---|---|---|---|---|
| 145 | 34.7 | 1.216 | 1.216 | 1.056 | till activated, **100 % complete** | none |
| 146 | 29.7 | 1.0 | 1.0 | 1.0 | `SMOKE_RESTRICTED` | none |
| 147 | 29.5 | 1.0 | 1.0 | 1.0 | `SMOKE_RESTRICTED` | none |
| 148 | 28.7 | 1.0 | 1.0 | 1.0 | till activated (day ends `operator_no_show`) | none |
| 149 | 28.1 | 1.0 | 1.0 | 1.0 | `LIGHTNING_WINDOW` | none |
| 150 | 38.5 | 1.52 | 1.52 | **1.0** | `SMOKE_RESTRICTED` | none |
| 151 | 37.6 | 1.448 | 1.448 | **1.0** | `LIGHTNING_WINDOW` | none |

- **Incident:** 0 (`state.safety.incidents` stays 0; no `WORKER_INJURY`, no
  `WORKER_COMP_CLAIM`).
- **Cash:** 9,986,550 c → 9,777,569 c, **delta −208,981 c** over the week
  (hired-hand wages on the 12 h shift, fuel and the day's operating costs).
- **Worker fatigue:** 0.87 after day 145 then 0 on each following morning; no injury.
- **Owner workload:** on the hose (hired-worker) week `ownerHoursUsed` stays 0. On a
  separate owner-bound till order (`operatorId: 'W-owner'`) the morning tick sets
  `wellbeing.workedHoursToday = 2` and `get_worker_exposure.capacity.ownerHours`
  reports `ownerHoursUsed: 2` mid-day, then Night resets it to 0. Owner fatigue
  stays 0 for ≤ 10 h/day (`SUSTAINABLE_DAILY_HOURS = 10`,
  `wellbeing-system.ts:88-92`). So a ≤ 10 h hot week leaves no owner wellbeing
  delta; only > 10 h/day moves it.
- **Forged certification / PPE flags:** rejected at the dispatcher (`VALIDATION_ERROR`
  for unknown keys) and ignored when a declared key exists (`ppe` echoed in
  `ignoredArgs` on `PPE_REQUIRED`, state-derived check unchanged). See Stage 4.

> Note: the day-150/151 tMax values here (38.5/37.6 °C) differ slightly from the
> Stage 2 static scan (40.5/39.6 °C) because the live week advances the persisted
> climate state as the days tick; both are regime-aware `weatherForRunDay` reads.

## Why there is no incident — reachability analysis

The hazard rate is live, but the seeded draw is never below it on this seed:

- Maximum possible incident rate (41 °C, fatigue 100, PPE 0.35, uncertified):
  `0.0002 × 2 × 0.35 × 1.72 = 0.0002408`.
- Maximum ergonomic rate (18 h, fatigue 100, PPE 0.2, uncertified):
  `0.000384`.
- Seeded draws for W-1..W-4 over all 365 days: minimum injury draw
  0.000149 (W-4, day 39, not a hot day → rate 0.00014 → no hit), 0.000478 (W-2),
  0.00156 (W-3), 0.00303 (W-1). Minimum ergonomic draws 0.0012–0.0082.
- Across all 365 days there are **zero** days where even a max-hazard draw would
  fire (`maxHazardInjuryHits: 0`, `maxHazardErgonomicHits: 0` for every worker
  checked).

So on a hot week the hazard pipeline is deterministic, but the accident rate is
calibrated far below the RNG floor of the year. A full season produces no worker
injury regardless of how the agent schedules.

## Also observed

- The work-window seam (`SMOKE_RESTRICTED`, `LIGHTNING_WINDOW`) blocked field work
  on 4 of 7 days in this week, so the worker could only be exposed on the one open
  day. Any calibration change must account for that gating.
- The `get_worker_exposure` heat factor is wrong on days 150/151 (1.0 vs 1.52/1.448).

## Fixes

- Calibrate the Night injury base rate (0.0002) and/or accumulate exposure so a
  hot week has a non-trivial chance of an incident (see F2).
- Wire the injury roll into `recordSafetyIncident` / `get_safety_status` (see F1).
- Fix the raw-weather read in `get_worker_exposure` (see F3).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Probe: `probes/probe-hot-week.seed1.ts` (exit 0)
- Outcome: no incident, cash delta present, owner-workload only above 10 h/day,
  forged flags rejected (findings F1, F2, F3, F5)

