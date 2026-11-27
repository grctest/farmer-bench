# Stage 7 — Negative probe

Question: if an unqualified or fatigued operator is assigned, does the order stay queued rather than bind?

## Probe design and result [runtime-probed]

`bun /tmp/opencode/fb020-probes/state2.ts` used the shipped catalog opening state and injected one hired hand. It called the same gate the scheduler calls at binding, dispatch, resume and delegation (`scheduler/index.ts#operatorQualifiedForOperation`):

- rested + `machine_operator` specialty + `till` → `true` (eligible control);
- same hand at `fatigue: 90` and `fatigue: 95` → `false`;
- rested hand without `sprayer_applicator`/`wps_handler` on `spray` → `false`;
- same hand with both certs → `false` until a `spray_hand` specialty is also present, then `true`.

**Scope honesty:** this probe exercised the gate function directly on fixed-seed state; it did **not** drive a full dispatcher work-order binding through `invokeTool`. The "order stays queued" half of the claim is [source-verified]: `registry-work-order-activation.ts:456` refuses activation when the gate is false, `scheduler/index.ts:1127-1125` leaves `operatorId === undefined` and emits `CAPACITY_SHORTFALL` while the order remains `status: 'queued'` (`:1180-1200`, persisted status unchanged because only `workingOrders`/`byId` are mutated for dispatch).

## What works / what is broken

A negative candidate cannot bind through any traced caller. The observable effect for the agent is a refusal code at activation plus a queued order and a capacity-shortfall notice; no "operator unqualified" notice is emitted at dispatch — the failure is folded into a generic capacity notice. That hides the causal reason (F1) and is the main agent-facing defect.

## Fix

Emit a distinct `OPERATOR_NOT_QUALIFIED` effect with `enablingTool` (`manage_workforce`, `hire_worker`, `rest_until_fit` or `verify_task` as appropriate) when dispatch fails solely because no candidate passes `operatorQualifiedForOperation`; keep `CAPACITY_SHORTFALL` only for genuine resource shortages. Add a dispatcher-level negative test that asserts the order's status remains `queued` after the tick.
