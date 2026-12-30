# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

**Verdict: Partially functional (source-verified).** All named failure modes have real state effects and specific, non-destructive rejection codes. Two defects are open: the scheduler rolls no-show per phase tick instead of per day (OPE-07, High) and `set_worker_schedule` does not preserve omitted optional fields (OPE-01, Medium).

## Evidence matrix

| Criterion | Evidence (source-verified) | Result |
|---|---|---|
| **Exposed** | `rest_worker`, `fire_worker`, `delegate_work_order`, `resume_work_order`, `verify_task`, `set_worker_schedule` | Pass |
| **Reachable** | All failure reasons derive from persisted state; no caller-supplied no-show or injury flag | Pass |
| **Executed** | No-show pauses order; injury stops availability; quit deactivates; failed review reopens; gates reject before work | Pass |
| **Effective** | Each failure removes availability or progress and produces a notice; no failure mints cash | Partial (OPE-07 overstates no-show rate) |
| **Observable** | Notices name the reason and enabling action; worker observation exposes fatigue, injury, risk fields | Pass |
| **Durable** | Paused/failed states persist; `resume_work_order` revalidates the same gates; rejected calls leave state unchanged | Pass |

## Complete trace

- **No-show:** `noShowProbFor` (`src/farmbench/engine/task-assignments.ts`) = `seam.noShowProb ?? 1 - reliability`, clamped 0–1; a hired operator starts with `noShowProb = 1 - reliability` (reliability 0.6–0.98 ⇒ 0.02–0.4). `rollTaskAttendance` draws on the seeded reliability stream. In `scheduler/index.ts:921-944` the roll runs for every progress tick of a bound hired operator using `taskSeq: completedClock.ticks`, even though the same order is evaluated on all four ticks of a day; a `no_show` pauses the order (`operator_no_show`) and emits `WORK_ORDER_PAUSED` with the reassign/resume path. `assign_task` rolls once per assignment.
  - **OPE-07 (High):** no per-day memo. For a 0.4 no-show operator, a day with four ticks has `1 - 0.6^4 ≈ 87%` chance of at least one no-show (and the work then pauses), versus the intended 40%. Fix: roll once per worker per day (e.g. a day-scoped `taskSeq`, or record the day on the worker seam and skip the roll once done). Regression: (positive) with a fixed seed and `noShowProb = 0.2`, a 30-day run shows ≈6 missed days, not ≈20; (negative) `noShowProb = 0` never pauses.
- **Injury / illness:** `rollInjury` / `rollWorkerIllness` at Night; `WORKER_INJURY` notice; `workerAvailable` false; scheduler pauses `operator_exhausted`; activation rejects `OPERATOR_EXHAUSTED`.
- **Quit:** `createLaborSystem` Night quits an employed hand only when `morale <= QUIT_MORALE_FLOOR` (15) with probability `max(0.05, resignationRisk(fatigue, payLate))`; notice `WORKER_QUIT`; the worker becomes unavailable.
- **Failed review:** `verifyTask` returns specific authorization errors; a failed critical review is re-opened (recoverable) and withheld pay is bounded; no state corruption.
- **Gate rejections (all non-destructive, specific):** `OPERATOR_EXHAUSTED`, `NOT_CERTIFIED`, `REGULATORY_BLOCK`, `INSUFFICIENT_SKILL`, `SPECIALTY_REQUIRED`, `DAILY_HOURS_EXCEEDED`, `OWNER_HOURS_EXCEEDED`, `PPE_REQUIRED`, `OPERATOR_NOT_QUALIFIED`, `FOREMAN_NOT_AUTHORISED`, `COLD_START_REFUSED`, `FUEL_REQUIRED`, `DUE_SERVICE`, `WAGE_OUT_OF_BAND`, `CATALOG_REQUIRED`, `HEADCOUNT_EXCEEDED`.
- **Schedule patch defect — OPE-01 (Medium):** `set_worker_schedule` (`src/farmbench/tools/registry/labor.ts:968-1047`) reads `timeOffDays = numberArg(input, 'timeOffDays', 0)` and writes it unconditionally (`timeOffDays: timeOff`). Calling it to change `shiftHours` therefore silently clears a previously approved time-off block. Only `housing` preserves the existing value. Fix: default `timeOffDays` to `assignedWorker.timeOffDays` when the argument is absent (and keep the 0–60 bound on an explicit value). Regression: (positive) set `timeOffDays=14`, then set `shiftHours=10`, and `timeOffDays` stays 14; (negative) an explicit `timeOffDays=70` still returns `VALIDATION_ERROR`.
- **Money safety:** no failure path posts a credit without a matching persisted work/ledger line; payroll requires accrued payable; rejected gate calls return the input state.

## Findings

- **OPE-07 (High)** — scheduler no-show per tick.
- **OPE-01 (Medium)** — `set_worker_schedule` non-patch semantics.
- **OPE-04 (Low)** — private `rollInjury` (see Stage 7).
