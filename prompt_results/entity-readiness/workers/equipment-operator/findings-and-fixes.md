# Findings and fixes — Equipment operator

Re-derived from current source (commit `412ab859d`) for `prompts/plan-prompt/workers-03-equipment-operator.md`. Evidence class: `source-verified` only — runtime behaviour was not re-probed.

| Id | Severity | Finding | Fix | Positive regression | Negative regression |
|---|---|---|---|---|---|
| OPE-07 | **High** | `src/farmbench/engine/scheduler/index.ts:927` — the operator no-show roll is re-executed on every phase tick of an active order with `taskSeq: completedClock.ticks` and no per-day memo, so a 0–0.4 per-day no-show probability is effectively applied per tick (0.4 ⇒ ~87%/day). Advertised attendance/economics are materially wrong. | Roll once per worker per day: add a day-scoped memo (e.g. record `attendanceDay`/`attendanceMissed` on `WorkerSeamState`) and skip `rollTaskAttendance` once the worker's day has been rolled; or key `taskSeq` on `day` for work-order attendance. | Fixed seed, `noShowProb = 0.2`, 30 active days ⇒ ~6 missed days (within tolerance), and a completed day does not re-roll at the next phase tick. | `noShowProb = 0` never pauses; two ticks in the same day never produce independent no-show draws. |
| OPE-01 | **Medium** | `src/farmbench/tools/registry/labor.ts:968-1047` — `set_worker_schedule` defaults `timeOffDays` to `0` and writes it unconditionally, so changing `shiftHours` silently clears a previously approved time-off block. Hidden state change and material agent friction. | Use the existing worker's `timeOffDays` as the default when the argument is absent (`numberArg(input, 'timeOffDays', assignedWorker.timeOffDays)`), keeping the 0–60 validation for explicit values. | Hire operator → `set_worker_schedule timeOffDays=14` → `set_worker_schedule shiftHours=10` ⇒ `timeOffDays` remains 14. | Explicit `timeOffDays=70` still returns `VALIDATION_ERROR`; `timeOffDays=0` can still clear time off deliberately. |
| OPE-08 | Low | `src/farmbench/engine/state/invariants-foundation.ts` — `assertLabourWorkers` checks wage is a safe non-negative integer but not within the operator's `machinery` band (1800–3200). A future code path bypassing the handler could persist an out-of-band wage. | Invariant-check `hourlyWageCents` against `ROLE_WAGE_BAND[role]` catalog bounds. | Loading a snapshot with an operator wage of 1000 or 5000 fails `assertStateInvariants`. | A legal 1800–3200 wage passes; owner `W-owner` is excluded. |
| OPE-04 | Low | `src/farmbench/engine/labor-system.ts:246` — `rollInjury` (and `rollWorkerIllness`, `runNightDomainPasses`) are module-private, so injury rates can only be exercised via a full Night/runner tick; direct deterministic unit tests are blocked. | Export the roll helper (or a narrow test seam) without changing its path in `createLaborSystem`. | Unit test asserts injury probability rises with fatigue/heat and falls with certification. | An injured operator with `daysRemaining > 0` is never re-injured. |
| OPE-09 | Low | `src/farmbench/tools/registry/labor.ts:441-445` — a bare `hire_worker` with no `skill` defaults to the seeded weekly best candidate (clamped to the market ceiling), whereas the audit prompt documents default skill `1`. | Document the market-driven default in `lat.md/machinery-labor.md` / tool description, or make the default literal 1 when the pool is empty. | Bare hire surfaces the chosen skill and its clamped value in the result. | Explicit skill 2.0 is still clamped to the market ceiling and reported as ignored/clamped. |

## Resolved / verified (not open)

- **OPE-02 (resolved in source):** the stale `1500–3200` range is not used; `hire_worker` validates against the operator's `machinery` band (1800–3200) via `ROLE_WAGE_BAND` and returns `WAGE_OUT_OF_BAND` with the real min/max.
- **OPE-03 (documented, not a defect):** `hiringCostCents` = base × seasonal surge × reliability upcharge is documented in `lat.md/machinery-labor.md`.
- **OPE-05 (not re-run):** citation drift was not re-verified with `lat check` in this pass; no claim is made either way.
- **OPE-06 (verified by design):** the `shiftHours × 1.5` cap is deliberate overtime (1.5× pay); the daily cap is enforced in `workerAvailable`, `withinOperatorDailyShiftCap` and scheduler dispatch.

## Note on severity

Only OPE-07 is High (materially misleading attendance rate / economics). OPE-01 is Medium (hidden state change). OPE-04, OPE-08, OPE-09 are Low (testability, invariant coverage, documentation drift). No Critical (no core-loop blocker, state corruption, harness crash or money mint) was found in source.


## Implementation status

All five open findings were already fixed in the shared tree (verified at commit
`c655e1504`; the fixes landed via concurrent worker commits). This pass added a
targeted regression suite and executed it.

Test file: `tests/unit/entity-readiness/workers-equipment-operator-findings.test.ts`

| Id | Status | Files verified | Test evidence |
|---|---|---|---|
| OPE-07 | IMPLEMENTED | `src/farmbench/engine/scheduler/index.ts` (`WORK_ORDER_ATTENDANCE_DAY_SEQ_BASE + absoluteRunDay(...)`) | same-day phase ticks agree (40 seeds); `noShowProb=0` never pauses |
| OPE-01 | IMPLEMENTED | `src/farmbench/tools/registry/labor.ts` (`hasTimeOff ? { timeOffDays: timeOff } : {}`) | `timeOffDays=14` survives a `shiftHours=10` edit; explicit `0` still clears; `70` → `VALIDATION_ERROR` |
| OPE-08 | IMPLEMENTED | `src/farmbench/engine/state/invariants-foundation.ts` (`wageBandBoundsForRole` wage-band check) | wage 1000/5000 throw; 1800/3200 pass |
| OPE-04 | IMPLEMENTED | `src/farmbench/engine/labor-system.ts` (`export function rollInjury`) | direct unit: below hours threshold no-op; fatigue raises / certification lowers injuries; injured worker never re-injured |
| OPE-09 | IMPLEMENTED | `lat.md/machinery-labor.md`, `src/farmbench/tools/registry/labor.ts` hire description | bare hire skill == market ceiling; declared `2` clamped and echoed in `ignoredArgs.skill` |

Command run (`10 pass, 0 fail`):

```
bun test tests/unit/entity-readiness/workers-equipment-operator-findings.test.ts
```

Note: the pre-existing `tests/unit/entity-readiness/workers-equipment-operator.test.ts`
EO-03 "a present operator progresses" case now fails on an unrelated newer gate
(`withinSpendAuthority` requires a `spendLimitCents` seam / machine-operator
certification). Not in this report's findings; left untouched.
