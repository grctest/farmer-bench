# Stage 2 — Scheduling

Gate verdict: **Partially functional** (source-verified). Scheduling records
are clean; reschedule semantics defeat the due gate (High, see findings PHH-A).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `schedule_health_programme herdId kind` | herd-health order 94.1, M/A/E, free | `scheduleHealthProgramme` | task record upsert by kind | due evaluated by diagnostics/alerts, no auto-run | herd.healthProgramme.tasks (≤12/herd) | OK data herdId/kind | none (free) | tools/registry/herd-health.ts:21-50; engine/herd-health-programme.ts:108-156 | source-verified | Partial |
| due evaluation | — | `taskIsDue` / `dueHealthTasks` | — | buildObservation alerts | lastDone/due ordinals | herdHealthAlerts | none | herd-health-programme.ts:423-466 | source-verified | Pass |

## Trace

- **Task identity:** `HP-${herdId}-${kind}` (:127) — one record per
  (herd,kind); reschedule replaces in place preserving lastDone/result
  (:133–140). Cap 12 new tasks/herd (:123–125) — with five kinds, the cap
  is unreachable via this tool (recordHealthTaskOutcome shares it).
  Free scheduling ✓ (no ledger).
- **Reschedule resets due to today (the defect):** new record always
  `dueDay: clock.day, status:'scheduled'` (:129–132) even when rescheduling
  a just-completed task. `taskIsDue` for status 'scheduled' is
  `now >= dueOrdinal` (:442–445) → immediately due. Loop:
  schedule (due today) → run diagnostic (complete) → schedule again (due
  today) → run again — same day, each run charged, interval never binds.
  The PHH-6 historical due gate (`TASK_NOT_DUE`, :246–258) is thus
  optional for any agent willing to reschedule. High (with stage 3's
  allowEarly bypass, two independent defeats).
- **Cross-year due arithmetic (correct):** absoluteDay = year·365+day
  everywhere (:103–105, 423–446); completed tasks re-due at
  lastDone+interval across year boundary ✓. `nextDueDay` in the
  TASK_NOT_DUE result computes `(lastOrdinal+interval) % 365 || 365`
  (:256–257) — day-of-year only, no yearIndex/nextDueYearIndex field, so
  across a year boundary the agent cannot tell *which* year the day is in
  from this field alone (clock context usually disambiguates). Low.
- **No auto-execution:** scheduled tasks never run themselves at Night —
  due tasks only alert (stage 1) and gate diagnostics. The persona must
  poll and call run_herd_diagnostic per task. By design ("schedules
  obligations"), but `schedule_health_programme` description ("Add or
  reschedule one preventive-health task") doesn't state it won't
  auto-run. Low observability.
- Unknown herd → `UNKNOWN_HERD` (:118) ✓ (unlike status tool);
  unknown kind → tool-level UNKNOWN_TASK (herd-health.ts:36–38) ✓.
- Options not exposed: no caller-chosen dueDay/interval — scheduling is
  always "due now". An agent cannot programme next month's pregnancy
  check; it can only mark due-now and rely on TASK_NOT_DUE after
  completion. Partial mechanic (Medium for the persona's "schedule by
  interval" premise): the interval exists only post-completion.

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective — records live, but
reschedule defeats intervals · Observable ✓ (alerts) · Settled ✓ (free,
no posting to duplicate) · Repeatable — repeat runs possible daily
(defect, not a feature).
