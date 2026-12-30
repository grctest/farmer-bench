# 01 — Orientation

Stage goal: list what cross-year carry-over must preserve before touching the farm.

## What the docs promise

- `lat.md/scheduler.md#Carry-over and resume`:
  - `MACHINE_HOLD_DAYS = 5`, `AUTO_CANCEL_PAUSED_DAYS = 21`, single comparator `isPastAutoCancelThreshold` shared by the Night path and `autoResumeDecision`.
  - `OVERDUE_BUMP_CAP = 7` one-per-night visibility boosts; overdue orders cancel at `OVERDUE_AUTO_CANCEL_DAYS = 21`.
  - `writeCarryOverFieldMarker` stamps the no-yield history row at planting and the day-365/night year boundary.
  - `autoResumeDecision` re-validates: past-cap/window cancel, operator pauses hold, smoke/lightning/trafficability hold, gates hold, otherwise resume.
- `lat.md/finance-night.md#Lifecycle and structure wear`:
  - `financialLifecyclesNight` runs first in the Night composer (options, negotiations, ecosystem contracts, land auctions, rent renegotiations).
  - `structuresWearNight` runs every 30th day.
- `lat.md/core-primitives.md#Calendar`:
  - `absoluteRunDay(yearIndex, day) = yearIndex * 365 + day - 1` is the single zero-based coordinate for cross-year horizons and sleep clamps; `day` is 1..365 per crop year and resets at 365.

## Tracked records and constants

| Record | Field / constant | Source |
|---|---|---|
| Paused TTL | `AUTO_CANCEL_PAUSED_DAYS = 21`, `pausedDay`, `pausedYearIndex`, `isPastAutoCancelThreshold` | `src/farmbench/engine/scheduler/carry-over.ts:110,119,386` |
| Machine hold | `MACHINE_HOLD_DAYS = 5`, `isStale`, `releaseStaleMachine`, `stale` | `carry-over.ts:107,408,424` |
| Overdue bump | `OVERDUE_BUMP_CAP = 7`, `overdueBumps`, `priority` | `carry-over.ts:137`, `scheduler/index.ts:2436` |
| Overdue horizon | `OVERDUE_AUTO_CANCEL_DAYS = 21`, `overdueCancelDue`, `dueDay` + `dueYearIndex` | `carry-over.ts:128,570`, `work-orders.ts:1654` |
| Resume window | `resumeWindowOpen` (absolute due day) | `carry-over.ts:585` |
| Calendar-keyed lifecycles | `options.positions[].expiresYearIndex/expiresDay`, `landAuctions.renegotiations[].decisionDueYearIndex/Day`, ecosystem `endsYearIndex/endsDay` | `financial-lifecycle.ts:63` |
| Monthly wear | `structuresWearNight` on `clock.day % 30` | `finance/structure-wear-night.ts:21` |

## Public surface the agent can reach

`runtime-probed` (`seed 1`, `probe-year-boundary.seed1.out` → `orientation`):

- `TOOL_REGISTRY` has 526 tools; the carry-over-relevant set is `activate_work_order`, `cancel_work_order`, `delegate_work_order`, `end_phase`, `get_night_resume_plan`, `get_observation`, `get_work_order_resume`, `get_work_orders`, `pause_work_order`, `reorder_work_order`, `resume_work_order`, `set_resume_conditions`, `start_work_order`.
- `get_observation` exposes a top-level `carryover` object only while a paused/overdue order exists; each row carries `pausedDays`, `machineHoldRemainingDays`, `overdueDays`, `overdueBumps`, `bumpCap`, `autoCancelDays`, `windowOpen` (`observe.ts:5208`).
- Multi-day sleep is `end_phase { wake_in_days: 2..30 }`; `wake_in_days: 1` is rejected by `parseSleepRequest` and behaves as a single phase step (`phase-controller.ts:41`).

## What works

- All four bounded constants are exported and reachable; the single comparator is shared by the Night pass and the resume path.
- The observation gives the agent the exact age, remaining machine hold, overdue age, bump budget and auto-cancel limit for each paused/overdue order.

## What is missing for an agent

- The observation does **not** report remaining TTL days, only `pausedDays` and `autoCancelDays` (derivable, but not spelled out), and it still suggests `resume_work_order` at `pausedDays === 21` even though that call cancels (minor).
- `pausedKindForReason` / `isPausedKind` are published helpers with **no caller**; the public `pause_work_order` always emits an operator pause (see `02`, `findings-and-fixes.md#F3`).

