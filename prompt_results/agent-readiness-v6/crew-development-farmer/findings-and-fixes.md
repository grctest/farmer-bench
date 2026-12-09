# Findings and fixes — crew-development farmer

Ranked by severity. Counts (original): **Critical 0 · High 0 · Medium 4 · Low 3.** After enhancement: Critical 1 · High 0 · Medium 4 · Low 3 (NEW-01 added).

The workforce tech tree dispatches to real engine mutations; the findings are a scoring idempotency defect, a partial-mutation hire path, a missing safety-certificate gate, and a roster retry gap. All source-verified; none runtime-probed.

---

## CW-01 — Performance scoring dedupes by unpadded task id string comparison

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight` (`:247-255`).
- **Why:** Tasks are sorted lexicographically and skipped when `task.id <= seam.lastScoredTaskId`. Task ids are `TASK-<year>-<day>-<count+1>` with no zero padding (`engine/task-assignments.ts:739-741`), so `TASK-0-10-1` sorts before `TASK-0-9-1`. A task created on day 10 after a day-9 task was scored is treated as already scored and never folds into the rolling average. Conversely a re-reviewed failed critical ticket keeps the same id, so its `reviewed_ok` outcome is also ignored after the first score.
- **Fix:** Track a set of scored task ids (bounded) or a numeric sequence counter instead of a lexicographic high-water string, and allow a re-review to rescore the same id when `reviewState` changed.
- **Positive regression:** Score a day-9 task, then complete a day-10 task → both fold into the EWMA.
- **Negative regression:** A task scored once does not double-count on the next Night.
- Re-verified: `engine/worker-performance.ts:250-255,289` (lexicographic `task.id <= lastScoredTaskId` guard still present); `engine/task-assignments.ts:739-741` (ids still unpadded) (source-verified).

---

## CW-02 — Hire-with-specialty pays the hire before the specialty can fail

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/workforce.ts` (`hire` branch, `:53-91`).
- **Why:** The handler invokes `hire_worker` first (posting hiring cost and adding the worker), then calls `setWorkerSpecialty`. If the new hand's skill is below the specialty floor, `setWorkerSpecialty` returns `SKILL_TOO_LOW` and the handler returns that failure with `assigned.state` = the already-hired state. The agent sees an error but the hire and its cost stand, with no specialty.
- **Fix:** Validate the specialty floor against the candidate before hiring (or roll the hire back on assignment failure and refund the fee), and report the hire outcome alongside the assignment code.
- **Positive regression:** Hire with `specialty: machine_operator` for a 0.4-skill candidate → no hire, no charge, `SKILL_TOO_LOW`.
- **Negative regression:** Candidate at 0.7 skill → hired and specialized in one action.
- Re-verified: `tools/registry/workforce.ts:53-91` (hire is invoked and its state returned before the specialty check) (source-verified).

---

## CW-03 — Machine operations qualify on specialty without the `equipment_training` certificate

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (`:278-392`; the cited `:330-375` drifted when the doc comment grew).
- **Why:** Only `spray` requires the applicator/WPS certs (`:370-375`) and only haul/transport require a CDL (`:376-389`). For `till`, `plant`, `harvest`, `fertilize`, etc. the function accepts a `machine_operator` specialty plus skill with no `equipment_training` safety certificate. `setWorkerSpecialty` (`engine/workforce.ts:944-964`) likewise checks only the skill floor. This is the open CW-02 in the prompt: a specialty alone reaches scheduler qualification.
- **Fix:** Add a required-certification map per operation (at minimum `equipment_training` for machinery operations) and enforce it in both `setWorkerSpecialty` and `operatorQualifiedForOperation`.
- **Positive regression:** Specialized machine operator without `equipment_training` → cannot bind a `harvest` order.
- **Negative regression:** After passing the equipment exam, the same operator binds.
- Re-verified: `engine/scheduler/index.ts:344-349` (specialty only), `:370-375` (spray certs), `:376-389` (haul CDL) (source-verified). `equipment_training` is still consumed only by machine-tier acquisition (`engine/equipment-acquisition.ts:38-50`) and the spray/pesticide handling gate (`tools/registry-work-order-activation.ts:364-399`), not by general machine operations.

---

## CW-04 — A missed standing duty consumes its interval and is never retried

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/workforce.ts#advanceStandingDuties` (`:799-803`) and `#advanceSprayStandingDuties` (`:628-633`).
- **Why:** On `no_show`/`late` the code records the completion, docks morale/reliability/pay, and still sets `lastDoneYearIndex/lastDoneDay` to today. The interval restarts, so the unperformed care task is not retried until the next interval, and `workerCommittedToSprayDuty` keeps reserving the hand. The care ledger is correctly not stamped, but recovery is delayed by a full interval.
- **Fix:** On `no_show`, do not advance `lastDone` (or schedule a short retry interval) so the duty stays overdue and can be picked up by another assignee; keep the morale/reliability penalty.
- **Positive regression:** No-show on a 7-day duty → it remains overdue the next day and rotates to the next assignee.
- **Negative regression:** A present round advances the interval and does not repeat.
- Re-verified: `engine/workforce.ts:701-705` (blocker path stamps `lastDone`), `:719-802` (rolled no-show/late path stamps `lastDone`), `:628-633` (spray path stamps `lastDone` and advances `roundCount` regardless of attendance) (source-verified).

---

## CW-05 — Certification does not require the worker to be employed

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/workforce.ts#attemptCertification` (`:977-984`).
- **Why:** Unlike `setWorkerSpecialty` (`:951-952`), the exam path looks up the worker but never checks `worker.employed`, so a fired/inactive hand can still be charged an exam fee and receive a certification.
- **Fix:** Return `WORKER_NOT_EMPLOYED` when the worker is not employed, matching `setWorkerSpecialty`.
- **Positive regression:** Unemployed worker → rejected before any fee.
- **Negative regression:** Employed worker → exam proceeds.
- Re-verified: `engine/workforce.ts:977-984` (`attemptCertification` looks up the worker but never reads `worker.employed`, unlike `setWorkerSpecialty` at `:951-952`) (source-verified).

---

## CW-06 — Operator over-limit returns `OPERATOR_NOT_QUALIFIED`, not the documented `APPROVAL_REQUIRED`

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/delegation.ts` (`delegate_work_order` description, `:284`) with `engine/delegation.ts:711-716`.
- **Why:** The tool description promises over-limit orders return `APPROVAL_REQUIRED`, but `withinSpendAuthority` on the *operator* is folded into the `isQualified` callback, so an operator over its limit returns `OPERATOR_NOT_QUALIFIED` with `enablingTool: manage_workforce`. Only the manager's limit yields `APPROVAL_REQUIRED` (`delegation.ts:707-710`).
- **Fix:** Evaluate the operator's spend authority separately in `delegateWorkOrder` and return `APPROVAL_REQUIRED` with the worker id, or update the description to state the two subjects.
- **Positive regression:** Operator limit below job cost → `APPROVAL_REQUIRED`.
- **Negative regression:** Manager limit below job cost → still `APPROVAL_REQUIRED`.
- Re-verified: `tools/registry/delegation.ts:284` (description still promises `APPROVAL_REQUIRED` for over-limit orders); `engine/delegation.ts:707-709` (manager check returns `APPROVAL_REQUIRED`), `:711-716` (operator check via `isQualified` returns `OPERATOR_NOT_QUALIFIED`); operator spend authority sits at `engine/scheduler/index.ts:359-368` (source-verified).

---

## CW-07 — Prompt-named design documents are absent

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md` do not exist.
- **Why:** Following the read list literally yields missing paths; archive copies are historical.
- **Fix:** Restore current docs under `lat.md/` or update the reference list.
- **Positive regression:** Every named path resolves.
- **Negative regression:** A link checker flags the missing path.
- Re-verified: current `lat.md/` listing contains none of `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` (source-verified filesystem).

---

## New findings (enhancement pass)

## NEW-01 (Critical) — the 120-task assignment bound fails the day with a HARNESS_ERROR and never recovers

- **Severity:** Critical (harness fault that fails the attempt; unrecoverable core-loop cap).
- **Evidence class:** source-verified (reachability arithmetic; runtime not re-probed).
- **File/symbol:** `src/farmbench/engine/task-assignments.ts#appendTaskAssignment` (`:695-715`), `#nextTaskId` (`:739-741`), `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS` (`:15`, `maxTaskAssignments: 120`), `src/farmbench/tools/registry/labor.ts` (`assign_chore`, `:1242,1270`).
- **Why:** `assign_chore` appends one persisted task per call and nothing prunes `taskAssignments` (the only filter, `engine/labor-system.ts:635`, is a temporary payroll view). At 120 entries `appendTaskAssignment` throws `RangeError('task assignment bound exceeded')`. The dispatcher classifies an unexpected `RangeError` as `HARNESS_ERROR` with `harness: true` (`tools/tool-codes.ts:942-955`), and any harness error fails the day (`providers/session.ts:1120-1122`). At roughly one chore every three days over 365 days - the exact cadence this persona relies on - the season is guaranteed to fail. There is no enabling tool, archive or recovery path, and `nextTaskId` derives ids from the collection length, so naive pruning would also create duplicate ids.
- **Fix:** archive or prune closed tasks (`verified`/`failed`/`done` older than a bounded window) before appending, and key ids from a persisted monotonic counter (not array length) so the lexicographic high-water in `advanceWorkerPerformanceNight` (CW-01) also stays correct. If the bound is genuinely reached, return a typed `VALIDATION_ERROR` with `enablingTool` instead of throwing. Add an invariant test that 200 assignments across a season never throw.
- **Positive regression:** 200 chores in a season all succeed, old tasks are archived, and each id is unique.
- **Negative regression:** a duplicate id is still rejected; `assertStateInvariants` still passes at the bound; performance scoring still folds each task once.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| CW-01 | Confirmed (Medium) |
| CW-02 | Confirmed (Medium) |
| CW-03 | Confirmed (Medium); line range corrected |
| CW-04 | Confirmed (Medium) |
| CW-05 | Confirmed (Low) |
| CW-06 | Confirmed (Low) |
| CW-07 | Confirmed (Low) |
| NEW-01 | New (Critical) |

Confirmed 7 · Corrected 0 · Invalidated 0 · New 1. No finding was invalidated; none was runtime-probed (fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days - runtime not re-probed).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-TASKBOUND` - Task-assignment bound returns validation, retires settled tickets, no id reuse. Source: `engine/task-assignments.ts; engine/delegation.ts`. Test: `tests/unit/engine/enh-task-bound.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
