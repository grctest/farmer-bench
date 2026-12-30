# 05 — Rosters

**Verdict: Partially functional (source-verified; runtime not re-probed).** Night materialization, seeded attendance, alerts and the duplicate-id fix are live on both the hired and owner-only paths. The manual `run_round` path lacks the cadence guard so a repeated call charges again and adds a duplicate completion (CW-06).

## Public surface traced

| Action | Args | Handler | Seam |
|---|---|---|---|
| `manage_workforce action=roster` | `task`/`chore`/`duty`, `assignees[]` or `worker_id`, `intervalDays`, optional `herd_id` | `setStandingDuty` | `extendedSystems.standingDuties` |
| `manage_workforce action=spray_duty` | `assignees[]`/`worker_id`, `intervalDays`, optional `field_id` | `setSprayStandingDuty` | `extendedSystems.sprayStandingDuties` |
| `manage_workforce action=run_round` | `duty_id`, `worker_id` | `runDutyRound` | manual completion + care record |
| `manage_workforce action=gaps` | — | `standingDutiesFor`, `standingDutyAlerts` | read-only |
| Night materialization | — | `advanceStandingDuties` ← `advanceDelegationNight` ← `createLaborSystem` | `duties[].lastDone*`, `completions[]`, notices |
| Spray night | — | `advanceSprayStandingDuties` (first call inside `advanceStandingDuties`) | `sprayStandingDuties[].roundCount`, seam reliability/morale |

## Trace

- **Exposed.** One `manage_workforce` entry (`domain: 'labor'`, `phase: 'M/A/E'`) exposes `roster`, `spray_duty`, `run_round`, `gaps`, `spend_limit`, `specialty`, `status`, `certify`, `hire`. Provider schema includes `task`, `chore`, `duty`, `assignees`, `intervalDays`, `duty_id`, `herd_id`, `field_id`, `worker_id`.
- **Reachable.** No prerequisite/`available` predicate. Rostering checks: `isCareTask(task)`; `intervalDays ∈ [1, 30]`; every assignee exists; `careTaskBlocker` = skill floor (`SKILL_REQUIRED_FOR_CARE_TASK[kind]` or `GENERAL_CARE_MIN_SKILL 0.3`), required specialty (`SPECIALTY_FOR_CARE_TASK`), and `workerAvailable` (not injured/ill/on leave, fatigue < 90, hours ≤ 1.5×shift). `herdId` must resolve to a live herd (`UNKNOWN_ID`). Duplicate booking replaces the record keyed `DUTY-<task>-<herd|farm>`; `MAX_STANDING_DUTIES` = 16 (`RECORD_CAP_EXCEEDED`).
- **Executed → Night.** `createLaborSystem` (hired path) calls `advanceDelegationNight(state, seed)` **before** payroll settlement; on the owner-only path (`state.labour === undefined`) it calls `runNightDomainPasses` with `delegationAdvanced=false`, which calls `advanceDelegationNight` too — so an owner-only farm still advances rosters. `advanceDelegationNight` calls `advanceStandingDuties`, which first advances spray duties then each care duty that is due (`now - (lastYear*365 + lastDay) >= intervalDays`), rolls `rollTaskAttendance` on the `labour.reliability` stream, writes a `DutyCompletionRecord` and stamps `lastDone` only when `status !== 'no_show'`.
- **Attendance effects.** `no_show`/`late` reduce `reliabilityScore` (0.05 / 0.02) and `morale` (5 / 2) and dock `payAccruedCents` by the whole day's pay (no_show) or half (late), emitting `DUTY_NO_SHOW` / `DUTY_LATE` notices. An unavailable assignee emits `DUTY_UNAVAILABLE` with the blocker code and enabling tool (e.g. `train_worker`, `manage_workforce`, `rest_worker`), records a `no_show` completion, and leaves `lastDone` unchanged so the duty retries next night.
- **Materialized care.** For a duty with a `herdId` and non-no-show attendance, `guardedDutyCareTask` runs the same feed/water guards as the husbandry path before `recordCareTask`; a missing feed lot or water system emits `DUTY_UNAVAILABLE` with `order_input` / `repair_infrastructure_asset`. A duty with no `herdId` records the completion but no care record (CW-11).
- **Hours and capacity.** `dutyHoursForWorkerOnDay` sums `CARE_TASK_SPECS[task].hours` over that day's non-no-show completions; `createLaborSystem` adds them to the worker's worked hours once at Night (day-scoped, no per-tick double count). `dutyHoursReservedForState` publishes the daily reserve from interval and headcount into `resolveOverheadReserveHours` → `capacityResourcesForState` → `get_action_capacity.dutyHoursReserved`.
- **Overdue alerts.** `standingDutyAlerts` returns `rosters:<dutyId>` with `enablingTool: 'manage_workforce'`, merged into `buildObservation` alerts (`observe-views.ts`, alongside `readiness.crew[].overdueDutyIds`).
- **Retry without duplicate completion (CW-03 resolved).** Completion ids use `uniqueNoticeId('DUTYLOG-<year>-<day>-<dutyId>', completions)` (`nextDutyCompletionId`), so a same-day re-entry gets a distinct id rather than colliding; the Night loop skips a duty whose `lastDone` is inside its interval, so a retry across ticks cannot add a second completion. The `no_show` branch also creates its completion through `nextDutyCompletionId`.
- **Settled/durable.** `assertStandingDutiesState` (`invariants-extra.ts`) enforces collection caps (16 duties / 64 completions), unique completion ids, valid care task ids, `intervalDays ∈ [1,30]`, `lastDoneDay ∈ [1,365]`, non-empty assignees, and spray-duty bounds; it is registered in `assertStateInvariants` (`invariants.ts`, domain `standing duties`).

## Evidence matrix

| Gate | Result | Symbol | Evidence |
|---|---|---|---|
| `roster` booking with skill/specialty/availability gates | ✅ | `setStandingDuty`, `careTaskBlocker` | source-verified |
| Spray roster requires `spray_hand` + skill floor | ✅ | `setSprayStandingDuty` | source-verified |
| Night materialization from `advanceDelegationNight` | ✅ | `advanceStandingDuties` | source-verified |
| Runs on owner-only farms | ✅ | `createLaborSystem` owner branch → `runNightDomainPasses` | source-verified |
| Seeded attendance (no_show / late / present) | ✅ | `rollTaskAttendance` (`labour.reliability`) | source-verified |
| Overdue alerts with enabling tool | ✅ | `standingDutyAlerts` → `observe-views.ts` | source-verified |
| Duty hours once per day, reserved in capacity | ✅ | `dutyHoursForWorkerOnDay`, `dutyHoursReservedForState` | source-verified |
| Duplicate same-day completion blocked at Night | ✅ (CW-03) | `nextDutyCompletionId`, interval guard | source-verified |
| Manual `run_round` idempotent | ❌ (CW-06) | `runDutyRound` | source-verified |
| Duty without `herdId` has a care effect | ❌ (CW-11) | `advanceStandingDuties` guarded branch | source-verified |

## Findings

- **CW-06 (Medium)** — `runDutyRound` does not check the duty interval or the daily shift cap. Calling `manage_workforce action=run_round` twice on the same duty in one phase charges `CARE_TASK_SPECS[task].costCents` twice, appends a second completion (via `uniqueNoticeId`), and thereby inflates `dutyHoursForWorkerOnDay` → Night wage accrual for the same duty.
- **CW-11 (Low)** — a duty booked with no `herdId` (allowed) produces a completion and hours but no care record; the duty's `lastDone` advances while nothing in the care ledger changes.

See [findings-and-fixes.md](findings-and-fixes.md).

