# Findings and fixes - worker illness and reassignment

Ranked by severity. No source, test, catalog, config or doc was modified. Evidence
classes: `source-verified (file:symbol)`, `runtime-probed`, `historical`.

Summary: **1 Medium, 6 Low, 3 Info** (no Critical/High).

---

## WIR-01 - MEDIUM - Paused-order alert recommends `delegate_work_order`, which is guaranteed to refuse

- **Evidence:** `source-verified` - `src/farmbench/engine/observe-views.ts` (paused-order
  alert, around line 4936) says for `paused_operator`/`operator_exhausted`:
  "call rest_worker, then delegate_work_order to reassign and resume_work_order to
  continue". `src/farmbench/engine/delegation.ts#delegateWorkOrder` accepts only
  `queued`/`proposed` orders (lines 842-844) and the tool maps the refusal to
  `enablingTool: 'activate_work_order'` (`src/farmbench/tools/registry/delegation.ts`
  lines 313-316). `runtime-probed`: delegating a `paused_operator` order returned
  `WORK_ORDER_NOT_QUEUED`. `rest_worker` does not shorten illness - the Night decrement
  is unconditional (`labor-system.ts` lines 720-727).
- **Why it matters:** an agent recovering from an illness-paused order follows the only
  published hint into a guaranteed refusal and may loop; the actual paths are
  `resume_work_order` with another qualified `operatorId`
  (`src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`) or
  `activate_work_order` on the paused order
  (`src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`).
- **Fix:** branch the message on the pause cause. For illness/injury say
  "resume_work_order with another qualified operator (the ill hand cannot be rested
  back early)"; keep `rest_worker` only for fatigue. Do not name `delegate_work_order`
  for a paused order.
- **Positive regression:** order paused by an ill operator -> alert names
  `resume_work_order`; calling it with a qualified healthy hand rebinds the operator.
- **Negative regression:** `delegate_work_order` on the same paused order still returns
  `WORK_ORDER_NOT_QUEUED` (the alert must not recommend it).

## WIR-02 - LOW - Illness, injury and fatigue all return `OPERATOR_EXHAUSTED`, and the remedy hint is `rest_worker`

- **Evidence:** `source-verified` - `src/farmbench/engine/delegation.ts#delegateWorkOrder`
  lines 852-858 returns bare `OPERATOR_EXHAUSTED` for `fatigue >= 90`, injury or illness.
  `src/farmbench/tools/registry/delegation.ts` line 284 documents only "fatigue or
  injury" and lines 317-318 map every `OPERATOR_EXHAUSTED` to `rest_worker`.
  `src/farmbench/tools/registry/labor.ts#assign_task` lines 1182-1195 adds
  `reason: 'worker is ill'` but still `rest_worker`;
  `src/farmbench/tools/registry-work-order-activation.ts` lines 337-347 adds
  `reason: 'worker_ill'` but still `rest_worker`.
- **Why it matters:** the agent cannot tell "wait N nights / reassign" from "rest the
  hand", and `rest_worker` cannot cure an illness. Three call sites return three
  different payload shapes for the same cause.
- **Fix:** keep `OPERATOR_EXHAUSTED` as a legacy alias for fatigue, and return a
  distinct `WORKER_UNAVAILABLE` with
  `data: { reason: 'illness' | 'injury' | 'fatigue', daysRemaining? }`; point illness at
  `get_observation`/`resume_work_order`, injury at `get_worker_performance`, fatigue at
  `rest_worker`.
- **Positive regression:** delegating to an ill hand returns the illness reason and the
  order is unchanged.
- **Negative regression:** delegating to a healthy rested hand succeeds as today.

## WIR-03 - LOW - `CrewReadinessObservation` omits the `illness` field the projection publishes

- **Evidence:** `source-verified` - `src/farmbench/engine/observe-views.ts` line 4743
  spreads `{ illness: worker.illness }` onto the readiness row, while
  `src/farmbench/engine/observe.ts#CrewReadinessObservation` (lines 1767-1861) declares
  `injury?` at line 1825 and no `illness?`. Object spread bypasses excess-property
  checking, so this compiles. `runtime-probed`: the ill row really did carry
  `illness: {daysRemaining: 2}` even though the type has no such field.
- **Why it matters:** typed consumers (UI, agent adapters) cannot see the illness record
  or its remaining days; the only illness signal in the readiness view is invisible to
  the type system.
- **Fix:** add `readonly illness?: WorkerIllnessState;` beside `injury` in
  `CrewReadinessObservation` and surface `daysRemaining` in the readiness row contract.
- **Positive regression:** an ill hand's readiness row type-checks with `illness.daysRemaining`.
- **Negative regression:** a healthy hand's row has no `illness` key and hashes unchanged.

## WIR-04 - LOW - An ill hand who leaves employment never recovers

- **Evidence:** `source-verified` - `src/farmbench/engine/labor-system.ts` returns the
  worker unchanged at line 709 (`if (!worker.employed) return worker;`) before the
  Night illness decrement at lines 720-727. `runtime-probed`: a hand with
  `employed: false, illness.daysRemaining: 2` still had `2` after four Night passes.
- **Why it matters:** stale illness persists forever on the record. It is hidden from the
  employed-filtered readiness view and a same-id rehire is refused (`DUPLICATE_WORKER`),
  so impact is state hygiene, not gameplay.
- **Fix:** decrement and clear `illness` (and `injury`) for unemployed hands too, or clear
  both on termination, keeping fatigue/wage paths employed-only.
- **Positive regression:** a resigned ill hand's illness clears after its remaining nights.
- **Negative regression:** no wage or fatigue change is posted for unemployed workers.

## WIR-05 - LOW - A hand recovering from illness cannot fall ill or be injured that same Night

- **Evidence:** `source-verified` - `labor-system.ts` computes the post-decrement
  `illness` locally (lines 720-727) but passes `updated` (built from the pre-decrement
  worker via `updateWorkerDay`) to `rollInjury` (line 828) and `rollWorkerIllness`
  (line 864). Both rolls bail when `worker.illness !== undefined`
  (`labor-system.ts#rollInjury` line 256, `#rollWorkerIllness` line 322). `historical`:
  the prior report recorded a seed-1 day-169 probe where a healthy hand caught a 2-day
  illness while a `daysRemaining: 1` hand recovered with no new onset.
- **Why it matters:** a deterministic one-night hazard-free gap that is neither
  documented nor tested; whether it is intended ("no back-to-back illness") is unstated.
- **Fix:** pass the post-decrement worker to both rolls, or add an explicit
  suppression constant/comment and a test if the gap is deliberate.
- **Positive regression:** on a recovery Night with a hitting draw, the hand can fall ill
  again (or the deliberate suppression is asserted).
- **Negative regression:** a hand still ill across the Night is never re-rolled.

## WIR-06 - LOW - The `WORKER_ILLNESS` notice carries no enabling tool and no duration

- **Evidence:** `source-verified` - `labor-system.ts` line ~866 emits
  `code: 'WORKER_ILLNESS'` with a message only.
  `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` maps `WORKER_INJURY` and
  `WORKER_QUIT` to `hire_worker` (lines 4509-4510) but has no `WORKER_ILLNESS` entry.
  `runtime-probed` (historical): the projected notice had no `enablingTool`.
- **Why it matters:** the only illness signal gives the agent no next tool and no
  recovery window; it must dig into crew readiness, whose type also hides the field
  (WIR-03).
- **Fix:** map `WORKER_ILLNESS` to `get_observation` (or `resume_work_order`) and include
  `daysRemaining` in the message.
- **Positive regression:** an onset notice carries `enablingTool` and remaining days.
- **Negative regression:** no other notice mapping changes.

## WIR-07 - LOW - `delegateWorkOrder` returns OK for an ill hand when the order is already bound to it

- **Evidence:** `source-verified` - `src/farmbench/engine/delegation.ts#delegateWorkOrder`
  returns `{ok: true, state}` for `order.operatorId === workerId` (lines 849-851) before
  the illness/injury/fatigue gate (852-858). `runtime-probed`: an order bound to ill
  `W-B`, delegated to `W-B`, returned `OK` with no notice and no hint that the hand is
  unavailable.
- **Why it matters:** an agent can read `OK` as "the ill hand is working the order";
  the scheduler then pauses it, producing a confusing OK-then-paused sequence.
- **Fix:** run the availability gate before the same-operator early return, or return OK
  with a `pausedOperator` note when the bound hand is unavailable.
- **Positive regression:** delegating an already-bound order to its ill hand is refused
  (or returns OK carrying the paused reason).
- **Negative regression:** delegating an already-bound order to its healthy hand stays
  a byte-identical no-op OK.

## WIR-08 - INFO - `workers-foreman.test.ts` imports `delegateWorkOrder` from the wrong module

- **Evidence:** `source-verified` - `tests/unit/entity-readiness/workers-foreman.test.ts`
  line 5 imports `delegateWorkOrder` from
  `../../../src/farmbench/engine/labor.ts`, but `grep` finds no such export there; it is
  owned by `src/farmbench/engine/delegation.ts#delegateWorkOrder` (line 823). The
  "ill workers can be replaced on queued work" regression is in this file (line 617).
- **Why it matters:** the module instantiation fails, so the only reassignment regression
  never runs. Not executed here: `bun test` is forbidden in this audit.
- **Fix:** import from `../../../src/farmbench/engine/delegation.ts`.
- **Positive regression:** the fixed file loads and the reassignment test asserts the
  illness refusal then a successful rebind.
- **Negative regression:** reintroducing the stale import fails the suite loudly instead
  of passing silently.

## WIR-09 - INFO - Illness duration constants and the invariant bound are expressed separately

- **Evidence:** `source-verified` - `labor-system.ts` lines 311-313 define
  `WORKER_ILLNESS_MIN_DAYS = 2` and `WORKER_ILLNESS_DURATION_DAYS = 3` (roll 2..4);
  `invariants-foundation.ts` lines 439-442 accept `1..4`. The 1-day value is only
  reachable after a Night decrement, which is correct, but the two ranges are not
  derived from one constant.
- **Fix:** publish one shared `WORKER_ILLNESS_MAX_DAYS = 4` used by both the roll and the
  invariant.
- **Positive regression:** the invariant rejects `0` and `5`, accepts `1..4`.
- **Negative regression:** the seeded roll never produces a value the invariant rejects.

## WIR-10 - INFO - `lat.md/invariants.md` attributes the illness bound to the wrong validator

- **Evidence:** `source-verified` - `lat.md/invariants.md` line 23 says
  `invariants-extra.ts` validates "bounded worker illness durations", but the check is
  `src/farmbench/engine/state/invariants-foundation.ts#assertLabourWorkers`
  (lines 439-442). `lat.md/state-seams.md` names `invariants-foundation.ts` correctly.
- **Why it matters:** a developer changing the illness bound is pointed at a module that
  contains no such check.
- **Fix:** move the clause to the `invariants-foundation.ts` sentence in
  `lat.md/invariants.md`.
- **Positive regression:** the doc's `@lat` link resolves to the module owning the bound.
- **Negative regression:** no other invariant claim changes.
