# 04 — Heat and ergonomics

## Persona intent checked here

Set shift lengths and approved leave so the crew is not worked past the heat/ergonomic/fatigue limits, and confirm the Night hazard actually reads live weather and worked hours.

## Tools, schema and registration

| Public tool | Provider schema keys | Phase | Handler |
|---|---|---|---|
| `set_worker_schedule` | `workerId`/`worker_id`, `shiftHours`, `timeOffDays`, `housing`, `escalation_contact`/`escalationContact` (WS-03 **resolved** in current source) | M/A/E | `laborToolEntries` (`tools/registry/labor.ts:962`) |
| `assign_task` | `kind`/`task`, `workerId`, `duration`/`hours`, `target_id`, `stopRule`, `manager_id`, … | M/A/E | `laborToolEntries` (`labor.ts:1132`) |
| `rest_worker` | `workerId` | M/A/E | `laborToolEntries` (`labor.ts:817`) |
| `manage_workforce action=spray_duty` / `run_round` | `action`, `assignees`, `intervalDays`, `dutyId`, `workerId` | M/A/E | `workforceToolEntries` (`tools/registry/workforce.ts:37`) |

`set_worker_schedule` validates `timeOffDays` in 0..60, `housing ∈ {provided, none}` and `shiftHours ∈ (0, 12]`; `housing: 'none'` feeds the morale target (`labor-system.ts:830`).

## Heat, strain and fatigue authorities

- **Live heat**: the Night roll reads `weatherForStateRead` for the run seed/climate/year and computes `heatInjuryFactor` (`engine/safety-system.ts:69`): `1 + max(0, tMaxC - 32) * 0.08`; applied in `rollInjury` (`engine/labor-system.ts:246`). `get_safety_status` uses the same `weatherForRunDay` authority (`observe.ts:1548`).
- **Repetitive strain**: `ergonomicInjuryRate` (`safety-system.ts:21`) starts past `ERGONOMIC_HOURS_THRESHOLD = 6` hours, adds `0.00008 * extra * (1 + fatigue/100) * mitigation`, caps at `0.002`, and mitigation is the PPE factor times 0.75 when certified.
- **Fatigue input**: `rollInjury` replays the day's worked hours from the Night cycle capped hours (`labor-system.ts:842-867`) and passes the worker's `fatigue`. `fatigueGainForHours` is `5 * (hours - 8)` capped 100; movement charges 2 h per order-phase tick; `NIGHT_FATIGUE_RECOVERY_POINTS = 12`.
- **Shift bounds / gating**: `workerAvailable` (`engine/labor.ts:518`) rejects employment/injury/illness, `timeOffDays > 0`, `fatigue >= 90`, or `hours > shiftHours * 1.5`; `workerWithinDailyShiftCap` enforces the same 1.5× cap across orders and chores (`engine/labor.ts`, `task-assignments.ts#planChore`).
- **Rest / recovery**: `rest_worker` books `max(1, ceil((fatigue - 89)/12))` days off; the Night pass decrements `timeOffDays` (`labor-system.ts:765`) and applies the 12-point recovery to every surviving hand. A hand on approved leave is excluded from dispatch, duty rosters and `workerAvailable`.
- **Rotation**: `setSprayStandingDuty` rotates the assignee list by the persisted `roundCount` (`engine/workforce.ts:734`), and `advanceStandingDuties` materialises the due duty with seeded attendance.

## Known defect

- **F-02**: `get_worker_exposure` (`labor.ts:2158`) derives its temperature from `dailyWeather(seed, day)` — uncalibrated, no climate regime, no year index — while settlement `rollInjury` and `get_safety_status` use `weatherForStateRead`/`weatherForRunDay`. The per-worker heat factor an agent reads can therefore disagree with the value the Night roll uses.

## Evidence matrix

| Claim | Exact symbol | Evidence class |
|---|---|---|
| `set_worker_schedule` now exposes `shiftHours`/`timeOffDays`/`housing` | `tools/registry/labor.ts` (962) + `exportToolSchemas()` introspection | source-verified |
| Shift/leave bounds are validated | `labor.ts` (971–1023) | source-verified |
| Night heat factor uses calibrated weather | `engine/labor-system.ts#rollInjury` (246) → `engine/weather.ts#weatherForStateRead` | source-verified |
| Repetitive strain curve and cap | `engine/safety-system.ts#ergonomicInjuryRate` (21) | source-verified |
| Fatigue/shift gating and recovery | `engine/labor.ts#workerAvailable` (518); `labor-system.ts` (765) | source-verified |
| Standby duty rotation increments a persistent round counter | `engine/workforce.ts` (734, 808) | source-verified |
| `get_worker_exposure` uses the uncalibrated weather helper | `tools/registry/labor.ts` (2158) + `engine/weather.ts#dailyWeather` (460) | source-verified |

## Stage assessment

- **Exposed / reachable**: pass (WS-03 closed).
- **Executed / effective**: pass — heat, strain and fatigue feed the Night `rollInjury`; rotation changes the assignee.
- **Observable**: partial — per-worker exposure heat factor is derived from a different weather authority (F-02).
- **Recoverable**: pass — `rest_worker` books leave and names the recovery path; rejections name `rest_worker`/`end_day`.
- **Runtime**: not probed.

## Post-remediation status (2026-12-31)

The Stage assessment above is the pre-remediation snapshot. F-02 is implemented and verified: `get_worker_exposure` uses the calibrated weather authority (`weatherForStateRead`/`weatherForRunDay`), matching settlement and `get_safety_status`.

