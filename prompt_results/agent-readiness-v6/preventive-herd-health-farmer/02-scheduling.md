# 02 — Scheduling

> Post-remediation (2026-12-31): implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The stage text below is the pre-remediation audit snapshot.


**Stage status: Partially functional.** `schedule_health_programme` registers,
is free, validates its inputs and persists a bounded per-herd schedule. The
interval arithmetic and year-boundary handling are sound, but rescheduling
silently resets the due date to "today", which lets an agent bypass every
published interval, and the record cap is unreachable.

Evidence snapshot: 2026-12-29, source-only. No runtime probe.

## Trace

| Trace field | Detail | Evidence |
|---|---|---|
| Public tool / action | `schedule_health_programme`, phase `M/A/E`, order 94.1, `domain: 'livestock'`, `prerequisite: 'livestock'`, `available: state.livestock.length > 0` → `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` | `source-verified` |
| Exact schema (generated) | `fallbackArgKeysFor('schedule_health_programme')` → `mutationToolArgKeys` keeps all recorded handler-surface keys: `action, herd_id, kind, task, operator_id, ...` (provider-visible keys include `herd_id`, `kind`, `task`; camel `herdId` is accepted only through `validationSchemaFor`/`normalizeToolArgKeys`) | `source-verified` |
| Handler | inline `invoke` in `registry/herd-health.ts` reads `herdId`/`herd_id` and `kind`/`task`; rejects non-`isHealthTaskKind` with `UNKNOWN_TASK` | `source-verified` |
| Engine mutation | `scheduleHealthProgramme(state, herdId, kind, clock)` in `src/farmbench/engine/herd-health-programme.ts#scheduleHealthProgramme` (line 117) | `source-verified` |
| Task profiles | `HEALTH_TASKS` (`herd-health-programme.ts:27`): vaccinate 2,500c/365d/skill 0.4; preg_check 1,800c/60d/0.6; lameness_score 900c/30d/0.5; fec 1,200c/90d/0.5 (`FEC_VALID_DAYS`); scc 800c/30d/0.6 | `source-verified` |
| Task id | deterministic `HP-${herdId}-${kind}` — one record per kind per herd; rescheduling replaces it | `source-verified` |
| Due arithmetic | newly scheduled ⇒ `status: 'scheduled'`, `dueDay: clock.day`, `dueYearIndex: clock.yearIndex` ("due now"); completed task due at `lastDoneYearIndex*365 + lastDoneDay + intervalDays` (`taskIsDue`, line 451) | `source-verified` |
| Year boundary | `absoluteDay(yearIndex, day) = yearIndex*365 + day`; `dueHealthTasks` compares absolute ordinals; the `TASK_NOT_DUE` branch projects `nextDueYearIndex` and `nextDueDate` across the boundary | `source-verified` |
| Persisted state / invariants | `herd.healthProgramme.tasks`; `invariants-extra.ts` validates task kind, `dueDay` 1..365, `dueYearIndex >= 0`, `result` 0..1, cap 12 | `source-verified` |
| Ledger / NAV | none — scheduling posts no ledger entry and is free | `source-verified` |
| Scheduler / Night caller | none — scheduling is a synchronous agent action; no Night job mutates the schedule | `source-verified` |
| Observation / alert | no notice at scheduling; `herdHealthAlerts` raises an alert only once `taskIsDue`, severity `high` past 30 days overdue, `enablingTool: 'run_herd_diagnostic'` | `source-verified` |
| Reschedule semantics | existing record is replaced: `dueDay` reset to `clock.day`, status back to `'scheduled'`; `lastDone*` and `result` are preserved; the interval gate is no longer consulted because `taskIsDue` only checks `dueDay` for non-complete tasks | `source-verified` |
| Record cap | `MAX_HEALTH_TASKS_PER_HERD = 12`; only 5 `HEALTH_TASKS` kinds exist and reschedule replaces by kind ⇒ `RECORD_CAP_EXCEEDED` is unreachable | `source-verified` |

## Early running

The handler passes `allowEarly: input['allowEarly'] === true` to
`runHealthDiagnostic`, but `allowEarly` is not in `fallbackArgKeysFor` nor in
`VALIDATION_ARG_KEYS`, so it is rejected by the closed domain validation schema
before the handler is reached. Diagnostics therefore run **only when due or
overdue** (or after a free reschedule, see below).

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Exactly one registry entry | Yes — `LIVESTOCK_ONLY_TOOLS`, `TOOL_BY_NAME` asserts uniqueness | `source-verified` |
| Provider-visible & exported | Yes — `providerVisibleTools` + `exportToolSchemas` | `source-verified` |
| Reachable from opening farm | Yes — H-001 layer ⇒ `livestock` active; phase M/A/E | `source-verified` |
| Free scheduling | Yes — no ledger write | `source-verified` |
| Interval arithmetic | Correct; `FEC_VALID_DAYS` shared with the FEC decision window | `source-verified` |
| Year-boundary due dates | Correct via absolute-day comparison | `source-verified` |
| Reschedule preserves interval gate | **No** — free reschedule resets `dueDay` to today and re-opens the task immediately (PHH-12) | `source-verified` |
| Diagnostics may run early | Only via reschedule; `allowEarly` is unreachable (PHH-10) | `source-verified` |
| Record cap enforced | Technically, but unreachable with 5 kinds (PHH-14) | `source-verified` |
| Unknown task / herd rejected | Yes — `UNKNOWN_TASK`, `UNKNOWN_HERD` (registered codes) | `source-verified` |

## Findings

PHH-10 (Low), PHH-12 (Medium), PHH-14 (Low).

