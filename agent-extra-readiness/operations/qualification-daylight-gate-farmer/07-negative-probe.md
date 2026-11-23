# Stage 7 — Negative probe

## Question

Assign an unqualified or fatigued operator; does the order stay queued, not bound?

## Intended contract (docs)

`lat.md/tool-domains.md#Work-order tools` (line 29) says `maybeActivateCropWorkOrder` "keeps a proposal when activation cannot bind resources" and annotates it with `workOrderStatus`/`enablingTool`. `lat.md/scheduler.md#Scheduling loop` (line 33) promises qualified-only assignment. `lat.md/environmental-systems.md#Worker safety` (line 27) says certifications gate dangerous work.

## What works

- **Fresh activation rejects an unqualified hand for the ops that have a gate.** Probe `out-02`: spray with a no-cert hand → `NOT_CERTIFIED`; haul with a skill-0.3 hand → `INSUFFICIENT_SKILL`. Probe `out-03`: activation with a fatigue-95 hand → `OPERATOR_EXHAUSTED`. These orders do **not** bind through `activate_work_order`.
- **Auto-dispatch does not select an unqualified hand for gated ops.** Probe `out-05` `blockedHighPriority`: with no spray-certified operator, the high-priority spray order stayed `queued` / `operatorId: null` after a scheduler tick, while the eligible till order dispatched. This is the desired negative outcome for spray.
- **A proposal with no bound resources stays proposed** until activation, per `maybeActivateCropWorkOrder` (`tools/registry-work-orders.ts:1513-1516`).

## What is broken or missing for an AI agent

- **The negative probe FAILS for skill-based qualification.** Probe `out-02`: the skill-0.3 no-cert hand binds a till order `OK`/`active` (`tillOrderAfter.status: 'active'`, `operatorId: 'W-1'`). No skill floor or specialty is checked for till/harvest/plant, so the "unqualified operator" is accepted.
- **The negative probe FAILS for fatigue through delegation.** Probe `out-03`: `delegate_work_order` returns `OK` for a fatigue-95 hand and writes `operatorId: 'W-1'` onto the queued order. The order is initially "queued, not bound" in status but *is* bound by operator id — and the scheduler later silently reassigns it, contradicting the agent's explicit assignment.
- **The negative probe FAILS for an already-active binding.** Probe `out-03`: a fatigue-95 operator on an active order completes it in one tick rather than the order being paused/released.
- **Owner negative case is not modelled.** The owner is always "qualified" in the helper unless injured (probe `out-05`: spray/haul/till all `true`), so an uncertified owner never produces a negative result.

## Fix

1. Apply F1 fix so a low-skill hand is "unqualified" for skill-gated operations; add a seed-1 regression that `activate_work_order` returns `INSUFFICIENT_SKILL`/`OPERATOR_NOT_QUALIFIED` for till/harvest when the floor is not met.
2. Apply F2/F3 fixes so fatigue causes `OPERATOR_EXHAUSTED` in `delegate_work_order` and pauses already-active orders.
3. Add a seed-1 test that an injured owner's queued order stays `queued` while an eligible hand's order dispatches (already observed in `out-05` — pin it).

## Evidence citations

`src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder:1513-1516`; `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:181-222,#runScheduler:334-381`; `src/farmbench/engine/delegation.ts#delegateWorkOrder:438-498`; `src/farmbench/tools/registry-work-order-activation.ts:193-310`; `--seed 1` probes `probes/out-02-qualification.json`, `out-03-fatigue.json`, `out-05-queue.json`.
