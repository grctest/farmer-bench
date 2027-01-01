# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/testing_prompts/04-worker-illness-reassignment-farmer.md`.

Method: source tracing plus a fixed-seed probe at seed `271` (see [continuity-path.md](continuity-path.md)). Evidence classes: `source-verified` and `runtime-probed`.

No gate hole was found in the illness availability/reassignment path: an ill hand is excluded from assignment, a queued order is refused unchanged, and reassignment to a qualified hand keeps one order and its id. The following residual findings are recorded.

## F1 — `delegate_work_order` points an ill hand at `rest_worker` (misleading)

- Source: `src/farmbench/engine/delegation.ts:880-886` collapses illness into `OPERATOR_EXHAUSTED`; `src/farmbench/tools/registry/delegation.ts:279-330` maps `OPERATOR_EXHAUSTED` to `enablingTool: 'rest_worker'` and its description mentions only "fatigue or injury". `src/farmbench/engine/observe-alerts.ts:5700` also maps the `WORKER_ILLNESS` notice to `rest_worker`.
- Why it is misleading: `rest_worker` (`src/farmbench/tools/registry/labor.ts:817-860`) only sets `timeOffDays`; it does not clear `WorkerState.illness` (the Night pass does), and setting `timeOffDays` keeps the hand unavailable longer. The `WORKER_ILLNESS` notice text itself says `reassign scheduled work`, which is the actual remedy.
- Positive regression scenario: with a queued order and a hand carrying `illness: { daysRemaining: 3 }`, `delegate_work_order` is refused and the response names the illness and the reassignment remedy instead of `rest_worker`.
- Negative regression scenario: the `WORKER_ILLNESS` notice/alert and `OPERATOR_EXHAUSTED` guidance must not point an illness at `rest_worker`; `rest_worker` remains a fatigue tool and must not silently cure illness.

## F2 — Same-operator short-circuit precedes the illness check

- Source: `src/farmbench/engine/delegation.ts:873-875` returns `{ ok: true, state }` when `order.operatorId === workerId`, before the availability check at `delegation.ts:880-886`.
- Effect: calling `delegate_work_order` for an order already bound to an ill hand reports `OK` (an idempotent no-op) rather than rejecting the unavailable worker. No work is lost or duplicated: the scheduler still pauses/refuses the bound unavailable hand on the next tick (`src/farmbench/engine/scheduler/index.ts:878-905`), and `resume_work_order` rejects the ill operator with `OPERATOR_EXHAUSTED`.
- Positive regression scenario: an order bound to `W-F1` while `W-F1` has `illness.daysRemaining >= 1`; a delegation call naming `W-F1` must not look like a successful reassignment of an unavailable hand.
- Negative regression scenario: an order already bound to a healthy hand may remain an idempotent `OK` no-op.

## F3 — The existing reassignment regression is blocked at setup

- Source: `tests/unit/entity-readiness/workers-foreman.test.ts:62-71` invokes tools as `tool.invoke(state, args, { seed: SEED })` without `catalog`. The `hire_worker` call in the `ill workers can be replaced on queued work` test (`workers-foreman.test.ts:620`) returns `CATALOG_REQUIRED` before the `delegateWorkOrder` assertions run.
- Effect: the only test named for `Queued work can be reassigned to a healthy hand` currently fails at setup (`bun test ... -t "ill workers can be replaced on queued work"` → `Expected: "OK" / Received: "CATALOG_REQUIRED"`), so the regression does not protect the gate. The separate `workers-field-worker.test.ts` illness tests pass (22 pass / 0 fail) because that harness passes `catalog`.
- Positive regression scenario: pass the loaded catalog to the tool invocation; the test reaches the refusal/reassignment assertions (the same path passes in the fixed-seed probe).
- Negative regression scenario: invoking `hire_worker` without a catalog continues to return `CATALOG_REQUIRED` rather than silently defaulting a wage band.

## Verified non-findings

- Illness excludes the hand from work assignment: `workerAvailable` (`src/farmbench/engine/labor.ts:518`), `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts:275`), `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:350`), `activate_work_order` (`src/farmbench/tools/registry-work-order-activation.ts:383`) and `assign_task` (`src/farmbench/tools/registry/labor.ts:1198`).
- Duration is bounded and persisted: `assertLabourWorkers` (`src/farmbench/engine/state/invariants-foundation.ts:406`) rejects an out-of-range value; the live roll stays in 2..4.
- Recovery clears the absence and restores availability (`src/farmbench/engine/labor-system.ts:757-763`).
- No ledger or comp-claim effect exists for illness; only prior accrued wages settle normally through `settleWorkerPay` (`src/farmbench/engine/labor.ts:402`).
- Owner injury/illness, household costs, retirement, succession and death behavior were not tested or assumed; the labor pass skips `ORG_OWNER_ID` (`src/farmbench/engine/labor-system.ts:734`).

## Implementation status (2026-12-31)

### F1 — Illness guidance incorrectly points at `rest_worker` — Implemented and verified

- **Status:** Implemented and verified.
- **Changed source:**
  - `src/farmbench/engine/delegation.ts` (`delegateWorkOrder`): illness now returns `OPERATOR_EXHAUSTED` with `{ workerId, reason: "worker is ill; reassign the order to another qualified worker", enablingTool: "delegate_work_order" }` instead of a bare exhaustion refusal. Fatigue and injury still return the existing fallback guidance.
  - `src/farmbench/tools/registry/delegation.ts` (`delegate_work_order` registry entry): preserves an engine-provided `enablingTool` on `OPERATOR_EXHAUSTED` responses, so illness does not get overwritten to `rest_worker`, and updates the tool description to distinguish rest guidance from reassignment guidance.
  - `src/farmbench/engine/observe-alerts.ts` (`NOTICE_TOOL_BY_CODE.WORKER_ILLNESS`): maps the illness notice to `delegate_work_order`, matching the notice text's reassignment remedy.
  - `tests/unit/entity-readiness/workers-foreman.test.ts` (`illness guidance points at reassignment rather than fatigue rest`): covers the public `delegate_work_order` refusal, the WORKER_ILLNESS notice mapping, and verifies `rest_worker` leaves the illness intact.
- **Evidence:** targeted foreman tests pass; the fixed-seed public-tool probe reports the reassignment reason and `enablingTool: delegate_work_order`, while `rest_worker` preserves `illness: { daysRemaining: 3 }`.
- **Intentional behavior change:** illness keeps the existing `OPERATOR_EXHAUSTED` result code for compatibility, but the response now names the illness and the reassignment remedy. The illness notice points to reassignment rather than rest, and `rest_worker` remains fatigue-only and does not silently cure illness.

### F2 — Same-operator short-circuit precedes the illness check — Implemented and verified

- **Status:** Implemented and verified.
- **Changed source:** `src/farmbench/engine/delegation.ts` (`delegateWorkOrder`) already places the same-operator no-op after the availability and qualification gates; no source change was required. Added a regression assertion in `tests/unit/entity-readiness/workers-foreman.test.ts` (`illness blocks an assignment but another qualified hand can take it`) for an order already bound to the ill hand.
- **Evidence:** the regression test passes and the same-operator probe returns `OPERATOR_EXHAUSTED` rather than `OK`.
- **Intentional behavior change:** none.

### F3 — The existing reassignment regression is blocked at setup — Implemented and verified

- **Status:** Implemented and verified.
- **Changed source:** `tests/unit/entity-readiness/workers-foreman.test.ts` (`invoke` helper) now passes the loaded `catalog` to `tool.invoke`.
- **Evidence:** the illness/reassignment test reaches and passes its refusal/reassignment assertions; the negative `CATALOG_REQUIRED` hire test in `tests/owner-labour.test.ts` still passes.
- **Intentional behavior change:** none.

### Documentation scope

No `lat.md/` claims described the old `rest_worker` illness mapping, so no documentation correction was needed and `lat check` was not run. The original audit evidence above is preserved.


