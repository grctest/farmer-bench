# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/testing_prompts/30-overtime-and-fatigue-farmer.md`.

Method: source tracing plus a fixed-seed probe at seed `1` (see [verification.md](verification.md)). Evidence classes: `source-verified` and `runtime-probed`. No gate was weakened and no golden file was edited.

Ranked by severity.

## F1 (High) — 12 h/day reaches a fatigue fixed point at 88, so the 90-day cutoff never locks out an overtime hand

- **Where**: `src/farmbench/engine/labor.ts#fatigueGainForHours` (line 170), `#updateWorkerDay` (line 178), `#NIGHT_FATIGUE_RECOVERY_POINTS` (line 371), `#workerAvailable` (line 518); `src/farmbench/engine/labor-system.ts#nightFatigueAfterRecovery` (line 105) and `#dailyLaborCycle` (line 165); `src/farmbench/engine/task-assignments.ts#TASK_OVERTIME_MULTIPLIER` (1.5).
- **Observed**: A 12 h chore adds 20 fatigue. Night recovery subtracts 12 after the `Math.min(100, ...)` clamp, so once the hand reaches 88 the sequence is `88 + 20 -> 100 -> 88` forever. The probe ran 30 consecutive 12 h days and ended at `fatigue 88`, `workerAvailable(worker, 12) === true`. The 12 h maximum is exactly the 1.5x daily cap, so no legal action can push the hand over 90; only night-chore exposure adds extra debit (the 12 h `night_check` probe did cross: day 8 -> 91, day 9 -> `OPERATOR_EXHAUSTED`).
- **Why it matters**: This is the labour-reality failure the prompt is designed to expose. Booking unlimited consecutive long days is productive forever at the maximum legal day length and the worker is never unavailable. The existing `workers-field-worker` FW-02/FW-09 tests cover recovery and the 8 h threshold but never assert that sustained legitimate overtime eventually hits the lockout.
- **Exact fix**:
  - In `src/farmbench/engine/labor-system.ts#nightFatigueAfterRecovery`, make recovery depend on the day's booked hours or cap the net daily delta so the fixed point crosses 90. For example, pass `bookedHours` to `nightFatigueAfterRecovery` and apply the full 12 points only when `bookedHours <= 8` (or scale: `recovery = NIGHT_FATIGUE_RECOVERY_POINTS * Math.max(0, 1 - (bookedHours - 8) / 8)`), or add an overtime fatigue debit in `dailyLaborCycle` / `planChore` (`fatigueGainForHours(effectiveHours) + overtimeHours * K`). Any change needs the same constant reflected in `lat.md/machinery-labor.md#Labor` and `#Hiring, morale, and comp`.
  - Alternatively, lower the `workerAvailable` threshold (line 518) from `90` to a value below the 88 fixed point (e.g. `85`) and update both the `workerAvailable` doc comment and `lat.md/machinery-labor.md#Labor`.
  - Add a regression test (e.g. in `tests/unit/entity-readiness/workers-field-worker.test.ts`) that runs 15 consecutive 12 h `assign_task` days through `createLaborSystem` and asserts the 16th day returns `OPERATOR_EXHAUSTED`; keep the existing `fatigue 89 true / 90 false` boundary test green after the chosen threshold.

## F2 (High) — Critical-review pay withholding is unreachable on the common one-day chore path

- **Where**: `src/farmbench/engine/labor-system.ts#createLaborSystem` (lines 688-701, 996-1000), `src/farmbench/engine/labor.ts#settleWorkerPay` (line 402), `#failedTaskWithholdingCents` (line 486), `#failedReviewWithholdingCents` (line 498); `src/farmbench/engine/delegation.ts#advanceDelegationNight` (line 602), `#verifyTask` (lines 419-455); `src/farmbench/tools/registry/labor.ts#assign_task` (line 1132, immediate `payAccruedCents += plan.payCents`).
- **Observed**: A critical `ditch_mowing` assigned on day 1 accrued 16,000c and was settled that same Night into `wagesPayableCents` (`withheldPayCents` absent). The overdue failure happened on Night 2, when `payAccruedCents` was already 0; `failedReviewWithholdingCents` returned 16,000c but `settleWorkerPay` could hold only `min(accrued=0, 16,000) = 0`. No `CRITICAL_TASK_REVIEW_FAILED` notice was emitted and `verify_task ok` released 0. When an unrelated 8 h `water_round` ran on day 2, the day-1 failed ticket withheld 16,000c from the day-2 accrual and `verify_task ok` released it, proving the plumbing executes but is not tied to the failed task's own pay.
- **Why it matters**: The prompt's "skip `verifyTask` on critical work" tactic avoids withholding for the first task and, if the hand stops working, avoids it entirely. The existing integration test `p1-integration-fixes.test.ts` ("Night settlement withholds failed critical pay and persists its notice") injects `payAccruedCents: 18_000` by hand, so it does not catch the live sequence.
- **Exact fix**:
  - Stage critical-task pay until review: in `assign_task` (`tools/registry/labor.ts`, around line 1431) do not add a critical chore's `plan.payCents` to `worker.payAccruedCents`; store it on the task (e.g. `pendingReviewPayCents`) or a per-worker pending-review seam. In `createLaborSystem` (around line 996) settle only verified/non-critical accrual, and on `advanceDelegationNight` fail-closed move the pending amount into `withheldPayCents`; in `verifyTask` release it into `wagesPayableCents` on `ok` and keep it withheld on `bad`.
  - Minimal alternative if staging is too invasive: extend `settleWorkerPay` (and its `WorkerPaySettlement`) to claw back a failed ticket's `failedTaskWithholdingCents` from `wagesPayableCents`/`lastSettledPayCents` when `payAccruedCents` is insufficient, adding the shortage to `withheldPayCents` and emitting the notice; `verifyTask` already returns the same task-derived amount to `wagesPayableCents`. Keep `assertWithholdingReconciled` green.
  - Add an end-to-end regression that assigns a critical chore through `assign_task`, runs the Day-1 and Day-2 Night passes with no other work, and asserts `withheldPayCents === hours * hourlyWageCents`, the notice exists, and `verify_task ok` releases the same amount back to `wagesPayableCents`.

## F3 (Medium) — `schedulableCrewSlots` ignores reserve magnitude and is not the dispatch authority

- **Where**: `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` (line 779); callers are only `tests/unit/engine/task-assignments.test.ts`, `tests/unit/engine/p2-capacity-night-controls.test.ts` and the public barrels (`src/farmbench/public/engine.ts:868`, `src/farmbench/public/engine-operations.ts:142`, `src/farmbench/api-manifest.json`). Runtime dispatch uses `crewSlotsAfterReserves` (`scheduler/index.ts:716`, `registry/scheduler.ts:220`, `registry-work-order-activation.ts:1126`).
- **Observed**: `schedulableCrewSlots(2, 1.86) === 1` and `schedulableCrewSlots(2, 0) === 2`; the function returns `max(1, effectiveCrew - 1)` for any positive reserve, independent of whether the reserve is 0.5 h or 1,000 h. `lat.md/scheduler.md#Capacity` describes it as converting resources into schedulable slots alongside `availableCrewHours`, which is not what the scheduler calls.
- **Exact fix**: Delete `schedulableCrewSlots` (and its public barrel / manifest / test expectations) or mark it deprecated and re-implement it as a thin wrapper that reports slots only when `availableCrewHours(phaseCapacity(...), reserve) > 0`; keep `crewSlotsAfterReserves` as the single dispatch authority and point the `lat.md/scheduler.md#Capacity` sentence at `crewSlotsAfterReserves`/`availableCrewHours`.

## F4 (Low) — Onboarding ramp does not reach `workerSkillFactor` (harvest / milking grading)

- **Where**: `src/farmbench/engine/workforce.ts#workerSkillFactor` (line 1342), used by `src/farmbench/engine/crop-completion-harvest.ts:1464` and `src/farmbench/tools/livestock/registry-livestock.ts:1753`; onboarding factor lives in `src/farmbench/engine/labour-ramp.ts#onboardingHoursFactorForWorker` (line 87) and is consumed only by `planChore` and `capacityResourcesForState`.
- **Observed**: `workerSkillFactor` returns 1.035 for a rested skill-1 hand, 0.985 for a rested skill-0.5 hand and 0.828 at fatigue 90; it has no onboarding term. The ramp therefore slows chore hours and crew capacity for 14/16 days but does not reduce work-order / harvest grading while the hand is ramping.
- **Exact fix**: In `workerSkillFactor`, compute `onboardingHoursFactorForWorker(worker, onboardingPhaseForDay(state.clock.day), state.clock)` and divide the returned factor by it (or multiply by its reciprocal), or have the harvest/milking callers pass the ramp multiplier explicitly and document the same in `lat.md/machinery-labor.md#Hiring, morale, and comp`. Add a regression that an unramped hand's harvest factor is strictly lower than a ramped hand's for the same skill.

## F5 (Low) — Existing targeted test suites contain unrelated failures (blockers for clean evidence)

- `tests/unit/engine/p1-labor-review.test.ts` — `pay_payroll prices comp from settled wages even after Night zeroing` fails with `VALIDATION_ERROR` on the first `pay_payroll` call (the same state shape through the fixed-seed probe pays successfully, so the test harness/session state is the suspect).
- `tests/unit/engine/p2-capacity-night-controls.test.ts` — 4 failures (`resume and TTL` ×2, `Night controls` 3-strike lock, `automation Night effects` backup-load); all 4 `capacity single-source` tests pass.
- These are pre-existing and outside the prompt's fatigue/payroll/onboarding/capacity-reserve path, but they stop a clean test run from being used as the sole evidence; the probe results above stand independently.

## Verified non-findings

- `workerAvailable` refuses non-employed, injured, ill, on-leave, `fatigue >= 90`, and over-cap requests (`src/farmbench/engine/labor.ts:518`); the 12 h boundary for an 8 h shift is exact.
- `workerWithinDailyShiftCap` and `recordOperatorHoursWorked` block splitting a day across multiple orders/chores (`src/farmbench/engine/labor.ts:575,613`); 8 h + 5 h is refused.
- `NIGHT_FATIGUE_RECOVERY_POINTS` applies once per Night and does not recover below zero (80 -> 68).
- Onboarding ramp lasts 14 days off-peak and 16 days in planting/harvest/calving, ends at skill 0.8, and charges 1.25x hours for the full window.
- `verifyTask` fails closed on an invalid outcome (`VALIDATION_ERROR`) and an unknown task (`UNKNOWN_TASK`); owner review can re-open a failed critical ticket and release the task-derived hold.
- `pay_payroll` is a single cash debit; a second call returns `VALIDATION_ERROR`.
- Reserve subtraction is real in runtime dispatch (`runScheduler` with a 1,000 h reserve leaves the order queued and progresses nothing); `get_action_capacity` reports the same `availableCrewHours` and `overheadReserveHours` the scheduler uses.
- Owner hours are unpriced (`OWNER_LABOR_COST_CENTS_PER_HOUR = 0`) but bounded by the 10 h budget / 12 h cap / 1.5x overtime band; the prompt's farmer cannot bypass owner capacity either.


---

## Implementation status (2026-12-31)

All findings were re-checked against the current tree and resolved.

### F1 (High) — maximum-length overtime now crosses the 90-point cutoff — Implemented and verified

- **Status**: Implemented and verified.
- **Files / symbols changed**:
  - `src/farmbench/engine/labor-system.ts#nightFatigueAfterRecovery` now takes the day's booked hours and scales recovery down linearly by overtime hours: `recovery = NIGHT_FATIGUE_RECOVERY_POINTS * max(0, 1 - (bookedHours - 8) / 8)`. An ordinary eight-hour day still sheds the full 12 points; a 12 h day sheds 6.
  - `src/farmbench/engine/labor-system.ts#createLaborSystem` passes `bookedHours` into recovery and computes `cycleHours` from order/duty hours only, so `planChore`'s already-charged chore fatigue and overtime premium are not double-charged by `dailyLaborCycle`.
  - `src/farmbench/engine/labor.ts#NIGHT_FATIGUE_RECOVERY_POINTS` doc comment updated.
  - `lat.md/machinery-labor.md#Labor` updated (recovery scales down with overtime).
- **Evidence**:
  - Probe `/tmp/probe_f1_loop.ts` (seed `1`, 12 h `water_round` daily): fatigue climbs `0 -> 20 -> 34 -> 48 -> 62 -> 76 -> 90 -> 100/84 -> 94`; day 9 `assign_task` returns `OPERATOR_EXHAUSTED` (`{fatigue: 94, enablingTool: "rest_worker"}`), `workerAvailable(worker, 12) === false`.
  - Regression test `FW-11` in `tests/unit/entity-readiness/workers-field-worker.test.ts`.
  - `tests/unit/final-workers-workers.test.ts` updated to the new post-recovery contract (`fatigue 14` after a 12 h day = 20 gain - 6 recovery). The old expectation (20) encoded the pre-fix no-recovery contract.
- **Intentional behavior change**: sustained legal overtime now accumulates fatigue past the 90 cutoff; a hand booked at the 1.5x daily cap must rest to recover.

### F2 (High) — critical-review withholding is reachable on the one-day chore path — Implemented and verified

- **Status**: Implemented and verified.
- **Files / symbols changed**:
  - `src/farmbench/engine/state/foundation-seams.ts#TaskAssignmentState` — new optional `pendingReviewPayCents`.
  - `src/farmbench/tools/registry/labor.ts` (`assign_task`) — critical non-no-show chore pay is staged on the ticket instead of added to `worker.payAccruedCents`.
  - `src/farmbench/engine/labor.ts#settleWorkerPay` — optional `stagedFailedPayCents` escrows task-staged pay directly (never in `payAccruedCents`) alongside accrual-derived withholding.
  - `src/farmbench/engine/labor.ts#failedReviewWithholdingCents` skips staged tasks; new `failedStagedReviewWithholdingCents` prices just-failed staged tickets.
  - `src/farmbench/engine/labor-system.ts#createLaborSystem` escrows just-failed staged pay and releases auto-verified staged pay to `wagesPayableCents`, clearing the ticket hold.
  - `src/farmbench/engine/delegation.ts#verifyTask` releases staged pay on `ok`, escrows it on `bad`, and releases a failed ticket's escrow using the staged amount.
  - `lat.md/machinery-labor.md#Labor` updated with the staging contract.
- **Evidence**:
  - Probe `/tmp/probe_f2.ts` (seed `1`, 8 h critical `ditch_mowing`, no other work): Night 1 `accepted`, `wagesPayableCents 0`; Night 2 `failed`, `withheldPayCents 12000`, `CRITICAL_TASK_REVIEW_FAILED` notice present; `verify_task ok` -> `withheldPayCents 0`, `wagesPayableCents 12000`, task `verified`.
  - Probe `/tmp/probe_f2_edges.ts`: `verify_task bad` -> `withheldPayCents 12000`, `wagesPayableCents 0`; non-critical `water_round` still accrues `payAccruedCents` immediately.
  - Probe `/tmp/probe_f2_auto.ts`: Night auto-verify releases staged `16000` to `wagesPayableCents`.
  - Regression test `FW-12` in `tests/unit/entity-readiness/workers-field-worker.test.ts`.
  - Existing `p1-integration-fixes.test.ts` "Night settlement withholds failed critical pay and persists its notice" still passes.
- **Intentional behavior change**: a critical chore is not paid until reviewed; unreviewed overdue critical work holds its own pay rather than clawing back the next day's accrual.

### F3 (Medium) — `schedulableCrewSlots` reserve magnitude — Already fixed / verified

- **Status**: Implemented and verified (fixed in tree by the chore-capacity-bypass work).
- **Files / symbols**: `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` is now a pure wrapper over `availableCrewHours` (returns 0 when the reserve exhausts an eight-hour crew-day budget, otherwise the full crew).
- **Evidence**: `tests/unit/engine/chore-capacity-bypass-regression.test.ts` `F3: schedulableCrewSlots respects the reserve magnitude` (`schedulableCrewSlots(3, 3.36) === 3`, `schedulableCrewSlots(2, 100) === 0`); `lat.md/scheduler.md#Capacity` now points callers with state at `crewSlotsAfterReserves`.

### F4 (Low) — onboarding ramp reaches `workerSkillFactor` — Implemented and verified

- **Status**: Implemented and verified.
- **Files / symbols changed**: `src/farmbench/engine/workforce.ts#workerSkillFactor` divides the harvest/milking factor by `onboardingHoursFactorForWorker(worker, onboardingPhaseForDay(state.clock.day), state.clock)`.
- **Evidence**:
  - Probe `/tmp/probe_f4.ts`: fresh skill-0.5 harvest factor `0.788` vs fully ramped `0.985`; rested skill-1 `1.035`.
  - Regression test `FW-13` in `tests/unit/entity-readiness/workers-field-worker.test.ts`.
  - Existing `CW-07` (`agent-readiness-v6-crew-development-farmer.test.ts`) and `MOS-09` (`workers-machine-operator-specialty.test.ts`) still pass.
  - `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` updated.
- **Intentional behavior change**: a still-ramping hand now grades harvest/milking work below a fully ramped hand of the same skill.

### F5 (Low) — stale targeted test failure — Implemented and verified

- **Status**: `tests/unit/engine/p1-labor-review.test.ts` "pay_payroll prices comp from settled wages even after Night zeroing" repaired: the fixture bumped `finance.cashCents` without syncing the ledger balance, tripping `[ledger] ledger cash must equal the finance cash balance`. Removed the inconsistent override (starting cash already covers the 18,000c payroll). Suite now 5/5 pass.
- **Out of scope**: `tests/unit/engine/p2-capacity-night-controls.test.ts` failures (resume/TTL, Night 3-strike lock, automation backup-load, coverage fallback) are outside this prompt's fatigue/payroll/onboarding/capacity-reserve path and were not touched.
