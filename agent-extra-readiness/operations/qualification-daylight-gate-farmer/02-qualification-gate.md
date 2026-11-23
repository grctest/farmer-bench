# Stage 2 — Qualification gate

## Question

Does `operatorQualifiedForOperation` gate binding by skill and authority for the operation?

## Intended contract (docs)

`lat.md/scheduler.md#Scheduling loop` (line 35) states the scheduler "enforces qualification, truck-slot, and fatigue rules" and names `operatorQualifiedForOperation` as the certification gate. `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` (line 59) publishes closed specialties with skill floors (machine operator 0.6, spray hand 0.6) and bounded spending authority. `lat.md/environmental-systems.md#Worker safety` (line 29) says `evaluateWorkSafety` gates dangerous work.

## What works

- **Spray certification is enforced end-to-end.** `operatorQualifiedForOperation` returns `false` for a no-cert hand on `spray` (probe `out-02` `spray.qualifiedDirect: false`) and the public `activate_work_order` returns `NOT_CERTIFIED` (`required: 'sprayer_applicator'`). The booking path also runs `evaluateWorkSafety` for pesticide handling (`tools/registry-work-order-activation.ts:216-252`).
- **Haul skill is enforced.** The skill-0.3 hand is `false` for `haul` and `activate_work_order` returns `INSUFFICIENT_SKILL` with `skill: 0.3` (probe `out-02`).
- **Authority is enforced on the manager.** `delegateWorkOrder` calls `withinSpendAuthority(state, managerId, order.acres)` and returns `APPROVAL_REQUIRED` when it fails (`engine/delegation.ts:465-467`).

## What is broken or missing for an AI agent

- **Skill and specialty floors do not gate 20 of 22 operations.** `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:181-222` returns `true` for any employed worker on `till`, `plant`, `harvest`, `fertilize`, etc.; skill is checked only for `haul`/`transport_machine`. Probe `out-02`: a skill-0.3, no-certificate `W-1` qualified for 20 operations and `start_work_order till` + `activate_work_order` bound the order `OK`/`active` to `W-1`. `WORKER_SPECIALTIES` floors (`workforce.ts:27-32`) are consumed only by `setWorkerSpecialty` (line 388) and `workerSkillFactor` (line 534, settlement pricing) — never by binding.
- **Authority is not part of this gate.** `operatorQualifiedForOperation` never reads `spendLimitCents`; `withinSpendAuthority` is called only in `delegateWorkOrder`, on the *manager*, so a direct `activate_work_order` binding is not authority-checked at all.
- **The owner bypasses certification entirely.** `operatorQualifiedForOperation:189-194` returns `!isOwnerUnavailable(...)` for `W-owner` before any cert/skill check. Probe `out-05`: `operatorQualifiedForOperation(W-owner, spray/haul/till)` all `true`, and auto-dispatch bound the owner to a spray order. The activation path shares this exemption (`registry-work-order-activation.ts:194` "owner exempt from certs"), so it is consistent with code but contradicts `lat.md/environmental-systems.md#Worker safety` as read by an agent.

## Fix

1. In `operatorQualifiedForOperation`, after the employed check, resolve the operation's required specialty (e.g. `machine_operator` for till/plant/harvest, `spray_hand` for spray) and require `worker.skill >= WORKER_SPECIALTIES[id].minSkill` plus the assigned specialty where the design intends it.
2. Either add an authority check to `operatorQualifiedForOperation` or document that authority is a *manager* gate and expose `withinSpendAuthority` in the work-order/crew observation so the agent can distinguish them.
3. For the owner, replace the blanket `true` with an explicit `OWNER_CERT_EXEMPT` reason returned to observation, or require the same certs for the owner in both the scheduler gate and the activation gate; update `lat.md/environmental-systems.md#Worker safety` to state the chosen policy.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:181-222`; `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES:27-32,#setWorkerSpecialty:388,#workerSkillFactor:534-545`; `src/farmbench/engine/delegation.ts#delegateWorkOrder:438-498`; `src/farmbench/tools/registry-work-order-activation.ts:193-265`; `--seed 1` probes `out-02-qualification.json`, `out-05-queue.json`.
