# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/scenario-prompts/55-crew-development-farmer.md`.
Method: static source verification (`source-verified` only; `runtime-probed` = none).

Severity legend: **Critical** (core-loop blocker / state corruption / harness crash / money mint), **High** (advertised capability dead / materially misleading / economically exploitable / major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/doc/helper drift).

## Resolved since the prior audit (verified in current source)

### CW-01 (was High) — spend limit unbounded above — **Resolved**

- `src/farmbench/engine/workforce.ts#setSpendLimit` now rejects `limitCents > MAX_SPEND_AUTHORITY_CENTS` (10,000,000) with `AUTHORITY_EXCEEDED`, and rejects non-finite/negative with `VALIDATION_ERROR`.
- Positive regression: `setSpendLimit(worker, 10_000_001)` → `AUTHORITY_EXCEEDED`, no seam write; `setSpendLimit(worker, 10_000_000)` → `OK`.
- Negative regression: `setSpendLimit(worker, -1)` → `VALIDATION_ERROR`; `setSpendLimit('no-such', 1)` → `UNKNOWN_WORKER`.

### CW-02 (was Medium) — matching specialty satisfied an equipment operation without a safety certificate — **Resolved**

- `src/farmbench/engine/workforce.ts#equipmentOperationSafetyGate` is the single authority; it requires `equipment_training` for every operation except `spray`, `milking`, `haul`, `transport_machine` (each keeps its own gate). It is called from `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (final branch) **and** from `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (`CD-02` block).
- Positive regression: a `machine_operator` with skill 0.9 but no `equipment_training` is refused `NOT_CERTIFIED` at activation and excluded from `qualifiedOperations`; after `manage_workforce action=certify certification=equipment_training` succeeds the same operation binds.
- Negative regression: `spray` still passes with `sprayer_applicator` + `wps_handler` and no specialty; `milking` passes with `milker` and no cert; the owner is exempt.

### CW-03 (was Medium) — same-day duplicate duty completions / notice ids — **Resolved**

- `src/farmbench/engine/workforce.ts#nextDutyCompletionId` (uses `core/ids.ts#uniqueNoticeId`) and the `now - last < intervalDays` guard in `advanceStandingDuties` prevent a second completion in the same window; notices use `uniqueNoticeId` with the day+worker in the key.
- Positive regression: two `end_phase` advances in the same day (Night once) record one completion for a daily duty; a retried tick inserts no duplicate id.
- Negative regression: a duty with `intervalDays = 1` advances once on day 2 and once on day 3 (two completions, distinct ids).

## Open findings

### CW-04 (Medium) — `APPROVAL_REQUIRED` names the wrong recovery tool

- **Where.** `src/farmbench/tools/registry/delegation.ts#delegationToolEntries` (`delegate_work_order` invoke), error branch:
  - `: result.code === 'APPROVAL_REQUIRED' ? { enablingTool: 'set_autonomy_policy' }`.
- **Why.** `set_autonomy_policy` only sets `reviewThreshold`/`autoVerify`; it cannot change `spendLimitCents`. The only public tool that changes spend authority is `manage_workforce action=spend_limit` (`workforce.ts#setSpendLimit`). An agent that follows the hint loops without clearing the gate (material recovery friction).
- **Fix.** Replace the `APPROVAL_REQUIRED` payload with `{ enablingTool: 'manage_workforce', argument: 'action=spend_limit', workerId: managerId }` (or a `set_spend_limit` hint consistent with the registry), and add the same hint to the scheduler refusal surface if one is added later.
- **Positive regression.** With a foreman limit below `delegatedJobCostCents(order.acres)`, `delegate_work_order` returns `APPROVAL_REQUIRED` whose `enablingTool === 'manage_workforce'` and whose `argument` names `spend_limit`; changing the limit with that tool and retrying returns `OK`.
- **Negative regression.** `set_autonomy_policy` alone leaves the same order refused with `APPROVAL_REQUIRED` (the hint must not be satisfied by an autonomy policy).

### CW-05 (Medium) — spend authority compares a provisional cost proxy, not the order's cost

- **Where.** `src/farmbench/engine/workforce.ts#delegatedJobCostCents` (called by `withinSpendAuthority`, `delegation.ts#delegateWorkOrder` and `scheduler/index.ts#operatorQualifiedForOperation`).
- **Why.** The cap checks `max(5,000, acres × 1,800)` cents. A real harvest/haul order's cost includes fuel, wear and paid operator hours (`postWorkOrderCosts`), which can be far above or below the proxy on either side. An agent can cap a foreman at 5,000c and still have that foreman bind a 40 ac job that settles at tens of thousands of cents, or refuse a cheap 2 ac job whose true fuel cost is ~1–2k. The cap is not a real spend control, only an area proxy (documented inline as "provisional estimate").
- **Fix.** Persist a state-derived estimate on the order at creation (`order.estimatedCostCents`, computed from the same helpers used by `postWorkOrderCosts`: diesel quote × burn, wear, plus `HOURS_PER_ORDER_PHASE_TICK`-derived crew hours × wage) and let `withinSpendAuthority` compare that value (falling back to the proxy only when an order carries none). Alternatively, evaluate `delegatedJobCostCents` from a published per-operation table in the catalog.
- **Positive regression.** A 40 ac order whose persisted estimate is 90,000c is refused to a foreman with a 50,000c limit, and passes after the limit is raised to 100,000c.
- **Negative regression.** A 1 ac order with an estimate below the limit binds; a `proposed` order with no estimate still uses the base 5,000c floor (never `0`).

### CW-06 (Medium) — manual `run_round` is not cadence- or day-idempotent

- **Where.** `src/farmbench/engine/workforce.ts#runDutyRound`.
- **Why.** Unlike the Night pass (`advanceStandingDuties`), `runDutyRound` does not check `now - (lastDoneYearIndex*365 + lastDoneDay) < intervalDays` and does not check `workerWithinDailyShiftCap`. Each call pays `CARE_TASK_SPECS[duty.task].costCents` (`pay(...)`), appends a completion (id via `uniqueNoticeId`, so it never collides) and stamps `lastDone`. A repeated call in the same phase therefore charges cash again, adds a second completion, and inflates `dutyHoursForWorkerOnDay` → the worker's Night wage accrual for one duty on one day.
- **Fix.** At the top of `runDutyRound`, after the duty lookup, add the same cadence guard as the Night pass (`if (now - last < duty.intervalDays) return { ok: false, state, code: 'NOT_DUE', ... }`), plus `if (!workerWithinDailyShiftCap(state, worker, spec.hours)) return { ok: false, state, code: 'OPERATOR_EXHAUSTED', data: { enablingTool: 'end_day' } }`, and only `pay()` when `guardedDutyCareTask` actually wrote a new record (compare state reference / use `careTaskClaimedThisTick`).
- **Positive regression.** Two `manage_workforce action=run_round` calls for the same `DUTY-...` in one morning phase: the second returns `NOT_DUE`, `finances.cashCents` is debited once, `completions` has one new entry, and `dutyHoursForWorkerOnDay` equals one duty's hours.
- **Negative regression.** After enough days to pass `intervalDays`, `run_round` succeeds again and the completion counter increases by exactly one.

### CW-07 (Low) — specialty has no effect on scheduler capacity or harvest settlement

- **Where.** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` (crew derived only from `1 + employed`) and `src/farmbench/engine/crop-completion-harvest.ts` (`workerSkillFactor(state, order.operatorId)`, which reads `seam.performanceScore`, `worker.skill`, `worker.fatigue` only).
- **Why.** The prompt's stated design intent lists "the specialty's actual effect on qualified assignment, scheduler capacity, and harvest quality". Only the first is live; specialty additionally changes chore work-quality (`task-assignments.ts#specialtySkillFactor`). Capacity and harvest settlement do not read it. This is consistent with the current `lat.md/machinery-labor.md` prose (which advertises `workerSkillFactor`, not specialty, for harvest), so it is a partial-mechanic/documentation mismatch rather than a broken gate.
- **Fix (design choice).** Either (a) document in `manage_workforce` / `lat.md` that a specialty gates qualification only, or (b) add a bounded specialty multiplier to `workerSkillFactor` (e.g. +0.03 when `seam.specialty === SPECIALTY_FOR_OPERATION[order.operation]`), keeping it inside the existing `[0.9..1.1]` band and recomputing golden fixtures.
- **Positive regression (b).** Two harvests on the same stand with identical skill/performance/fatigue: the `machine_operator`'s `workerSkillFactor` is strictly higher than an unspecialised hand's, so its harvested lot value is strictly higher.
- **Negative regression (b).** `capacityResourcesForState.crew` stays `1 + employed` regardless of specialty (capacity is not a skills effect).

### CW-08 (Low) — `train_worker` description contradicts its certification branch

- **Where.** `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries` (`train_worker`).
- **Why.** The description states "A named certification is not granted here; it requires a paid, seeded exam through `manage_workforce(action=certify)`", but the handler's `certification.length > 0` branch calls `attemptCertification` and returns `OK` with `examPassed: true` and `costCents: 6000`. In addition (a) the `cashCents < TRAINING_COST_CENTS` (12,500) check runs before the cert branch (the cert path only costs 6,000, so a farm with 6,000–12,499c is refused a legal exam), and (b) the `worker.skill >= MAX_WORKER_SKILL` check returns `SKILL_CAPPED` before the cert branch, so a max-skill hand cannot earn a certificate through `train_worker`.
- **Fix.** Delete the `certification` branch (and its description) so the tool is training-only, or — if dual use is intended — update the description, move the `certification` branch ahead of the skill-cap check, and price the cash check from `CERT_EXAM_COST_CENTS` in that branch.
- **Positive regression.** `train_worker` with no `certification` adds +0.1 skill and debits 12,500c, leaving `certifications` unchanged; with a `certification`, if kept, it debits 6,000c and returns the seeded exam outcome.
- **Negative regression.** `train_worker certification=sprayer_applicator` on a skill-2.0 worker is not refused by `SKILL_CAPPED` before the exam; a farm holding 7,000c can take the 6,000c exam; a pre-existing certificate returns `ALREADY_CONTAINED` with no charge.

### CW-09 (Low) — `delegateWorkOrder` idempotent early-return skips authority and qualification

- **Where.** `src/farmbench/engine/delegation.ts#delegateWorkOrder` — `if (order.operatorId === workerId) return { ok: true, state };` occurs before the exhaustion, foreman-blocklist, spend-authority (`withinSpendAuthority`) and `isQualified` checks.
- **Why.** Re-delegating a stale binding returns success even after the worker's spend limit was lowered, the worker lost/never had the specialty, or the order's operation changed. The agent gets an `OK` for a binding dispatch would refuse on the next tick.
- **Fix.** Move the equality short-circuit below the spend/qualification checks (or return the same code the gate would return when the binding is stale), so a re-delegation re-validates and any stale binding is reported.
- **Positive regression.** A worker already bound to an order whose spend limit is then lowered below the proxy returns `APPROVAL_REQUIRED` on re-delegation.
- **Negative regression.** Re-delegating an already-bound, still-qualified order returns `OK` with no new notice or operations-log entry (no duplicate side effects).

### CW-10 (Low) — `setSpendLimit` accepts non-foreman/unavailable workers and cannot be cleared

- **Where.** `src/farmbench/engine/workforce.ts#setSpendLimit`.
- **Why.** The docs and tool description call it a "foreman spending limit", but the helper only checks `workerById` exists, so a limit can be set on an ordinary hand, an injured hand, or an on-leave hand. There is also no way to remove a limit (only set it up to the 10,000,000c ceiling), and `setSpendLimit` does not check `worker.employed`.
- **Fix.** Require an employed (and optionally `role === 'foreman'`) worker, and accept `limitCents = null`/`undefined` (or a `clear` flag) to remove `spendLimitCents` from the seam.
- **Positive regression.** `setSpendLimit(nonForeman, 50_000)` → `FOREMAN_NOT_AUTHORISED`; `setSpendLimit(foreman, 50_000)` → `OK`; clearing returns a seam with no `spendLimitCents`.
- **Negative regression.** After clearing, `withinSpendAuthority` returns `true` for any cost.

### CW-11 (Low) — a roster with no `herdId` records a completion with no care effect

- **Where.** `src/farmbench/engine/workforce.ts#advanceStandingDuties` — `if (status !== 'no_show' && duty.herdId !== undefined)` guards the care record; with `herdId === undefined` the duty still stamps `lastDone` and records a completion.
- **Why.** `setStandingDuty` accepts `herdId` omitted. The duty then consumes roster space and a worker's shift hours while writing nothing to the care ledger (`careStatus` never changes). The agent sees `OK`, `lastDoneDay` advancing and `dutyHoursReserved > 0`, but no welfare effect.
- **Fix.** Require `herdId` for care tasks that are herd-scoped, or explicitly document farm-level duties as labour reservations only; alternatively record a farm-level `recordCareTask` when the task is farm-scoped.
- **Positive regression.** `roster` with a herd-dependent task and no `herdId` returns `VALIDATION_ERROR` (or records care if made farm-scoped).
- **Negative regression.** A herd-scoped duty with a `herdId` still books `recordCareTask` exactly once per due day.

### CW-12 (Low) — `set_worker_schedule` clears `timeOffDays` when omitted

- **Where.** `src/farmbench/tools/registry/labor.ts#laborToolEntries` (`set_worker_schedule`) — `const timeOff = numberArg(input, 'timeOffDays', 0)` and `timeOffDays: timeOff` are written unconditionally.
- **Why.** Editing only `shiftHours` or `housing` silently resets an approved leave window to 0, making a hand available again while they are on leave (and the "approved leave blocks assignment" guarantee is lost). It also makes the tool non-idempotent for unrelated fields.
- **Fix.** Default `timeOffDays` to the worker's current `timeOffDays ?? 0` and only write it when the caller supplied it.
- **Positive regression.** With `timeOffDays = 5`, calling `set_worker_schedule { worker_id, shiftHours: 6 }` leaves `timeOffDays === 5`.
- **Negative regression.** Passing `timeOffDays: 0` explicitly clears the leave window.

## Regression test anchors (committed artifacts, not executed here)

Existing suites that exercise this area (presence is `committed-artifact` only — no claim of a pass):

- `tests/unit/agent-readiness-v2-crew-solo.test.ts`
- `tests/unit/v6-workforce-compliance.test.ts`
- `tests/unit/workerfixes-hire-delegation.test.ts`
- `tests/unit/workerfixes-fatigue-specialty.test.ts`
- `tests/unit/r52c-agent3-labour-ppe.test.ts`
- `tests/unit/workerfixes-community.test.ts`

