# Continuity path: illness onset -> unavailability -> reassignment -> recovery

Scenario: seed `1`, default ruleset, canonical opening farm, two hired operator hands
`W-A`/`W-B`, one crop year. Evidence classes: `source-verified (file:symbol)`,
`runtime-probed`, `not probed`.

## 1. Illness onset

- **Source.** `src/farmbench/engine/labor-system.ts#rollWorkerIllness` draws the daily
  hazard `WORKER_ILLNESS_DAILY_RISK = 0.003` on the `labor` stream at phase coordinate
  `rngPhaseCoordinate(yearIndex, 'night', 'worker-illness', worker.id)` and the duration
  from a second coordinate `worker-illness-duration`; the result is
  `WORKER_ILLNESS_MIN_DAYS (2) + floor(draw * WORKER_ILLNESS_DURATION_DAYS (3))`, i.e.
  `2..4` nights. It runs only in the Night labor pass and only when the hand is not
  already injured or ill (`labor-system.ts` lines 316-348).
- **Runtime.** Recomputing the same stream/coordinate with `uniform(seed,'labor',day,...)`
  gives the first hit for `W-B` on day 169 (none for `W-A`). Running the real Night pass
  at day 169 produced `W-B {daysRemaining: 2}` and no illness on `W-A`.
- **Verdict: deterministic and seed-addressed.** Same seed -> same onset day and duration.

## 2. Availability (ill hand excluded)

- **Source.**
  - `src/farmbench/engine/labor.ts#workerAvailable` returns false when
    `worker.illness !== undefined` (also injury, time off, fatigue >= 90, over-shift).
  - `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` calls
    `workerAvailable`, so dispatch, activation and chore assignment share the gate.
  - On the Night pass `hoursWorked = injury === undefined && illness === undefined ? rawHours : 0`,
    so the ill hand books no hours and no wage for the day
    (`labor-system.ts`, around lines 762-775).
- **Runtime.** `assign_task {kind:'water_round', workerId:'W-B'}` returned
  `OPERATOR_EXHAUSTED` with `data.reason: 'worker is ill'` and
  `data.enablingTool: 'rest_worker'`.
- **Duration bounded and persisted.** `WorkerIllnessState` is part of `WorkerState`
  (`src/farmbench/engine/labor.ts#WorkerState.illness`), survives state copies and is
  bounded by `src/farmbench/engine/state/invariants-foundation.ts#assertLabourWorkers`
  (`daysRemaining` must be a safe integer in `1..4`).
- **Verdict: held.**

## 3. Reassignment

- **Source.** `src/farmbench/engine/delegation.ts#delegateWorkOrder` accepts only
  `queued`/`proposed` orders (`WORK_ORDER_NOT_QUEUED` otherwise), rebinds the single
  order's `operatorId` in place (no new order), and refuses an injured/ill/fatigued hand
  with `OPERATOR_EXHAUSTED`. The scheduler still owns progress and emits
  `WORK_ORDER_REASSIGNED` if a delegated hand becomes unavailable
  (`src/farmbench/engine/scheduler/index.ts`, around line 1412). A manual
  `resume_work_order` also rebinds the operator and re-checks qualification
  (`lat.md/scheduler.md#Carry-over and resume`).
- **Runtime (seed 1).**
  - Delegating a proposed till order to ill `W-B`: `OPERATOR_EXHAUSTED`,
    `enablingTool: 'rest_worker'`; the order stayed `proposed` with `operatorId: null`.
  - Delegating the same order to a healthy but non-qualified hand: `OPERATOR_NOT_QUALIFIED`
    (expected gate, not a bug).
  - Delegating an order already bound to ill `W-B` back to `W-B`: `OK` - see finding
    WIR-07.
  - Delegating a `paused_operator` order: `WORK_ORDER_NOT_QUEUED` with
    `enablingTool: 'activate_work_order'`; `resume_work_order` with a hand that was not
    qualified for the operation returned `OPERATOR_EXHAUSTED` and left the order bound to
    `W-B`.
- **Verdict: the rebind path is single-order and cannot duplicate work; the refusal
  hints are misleading (findings WIR-01/WIR-02).** A successful positive rebind needs a
  hand with the operation's specialty (`machine_operator` for till); the probe hands had
  none, so the positive rebind was not observed end-to-end at runtime - it is
  source-verified through `delegateWorkOrder`/`resume_work_order`.

## 4. Recovery

- **Source.** Night pass decrements `daysRemaining` for employed hands and drops the
  record at zero (`labor-system.ts` lines 720-727); `workerAvailable` then returns true
  again. Approved time off is handled on the same branch.
- **Runtime.** Starting from `daysRemaining: 2`, two real Night passes cleared the
  record and the hand was available again.
- **Gap.** An unemployed ill hand never recovers (finding WIR-04), and the recovery
  night cannot roll a fresh injury/illness (finding WIR-05).

## 5. Observation, notices, invariants

- **Observation.** `src/farmbench/engine/observe-views.ts` publishes the illness record
  on readiness rows (`...(worker.illness === undefined ? {} : { illness: worker.illness })`,
  line 4743). Runtime row keys included `illness: {daysRemaining: 2}`. The declared
  `src/farmbench/engine/observe.ts#CrewReadinessObservation` has `injury?` at line 1825
  but no `illness?` - finding WIR-03.
- **Notice.** Onset emits `WORKER_ILLNESS` with
  `${worker.id} is temporarily ill; reassign scheduled work`
  (`labor-system.ts` line ~866). `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
  maps `WORKER_INJURY` and `WORKER_QUIT` to `hire_worker` but has no `WORKER_ILLNESS`
  entry (lines 4509-4510), and the message carries no remaining days - finding WIR-06.
- **Paused-order alert.** `observe-views.ts` (around line 4936) tells the agent, for an
  `operator_exhausted` pause, to call `rest_worker`, then `delegate_work_order`, then
  `resume_work_order`. `delegate_work_order` refuses paused orders - finding WIR-01.
- **Invariants.** Illness bound `1..4` is checked in `assertLabourWorkers`
  (`invariants-foundation.ts` lines 439-442), not in `invariants-extra.ts` as
  `lat.md/invariants.md` line 23 claims (finding WIR-10). The invariant hub was not
  re-probed across a full tick; the validator was read, not executed.
