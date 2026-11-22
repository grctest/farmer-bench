# Stage 3 - Instruction quality

**Question:** does grading the ticket's instruction wording change execution or cost?

## Intended behavior

`lat.md/engine-support#Timing and task assignment` documents `scoreTaskInstruction` grading instruction quality, and `lat.md/runner-scripts#Delegation and detection` records that instructions are scored and audited. `src/farmbench/engine/spray-ticket-terms.ts#scoreSprayTicketInstruction` specialises that grader for spray: the order wording is the instruction, the zone/field is the target, and `formatSprayStopRule` renders the cutoff as a chore-style stop rule using `kind: 'spray_guard'` (`:119-140`). The persona's edge is that a specific instruction executes exactly while a vague one is reworked and penalised.

## What works now

- `createOperationWorkOrder` captures `instructionText` or `instruction` at `src/farmbench/tools/registry-work-orders.ts:311-316`, stores it on the order at `:351-356`, and appends an `InstructionAuditState` with `vagueFlag: scoreWorkInstruction(rawInstruction).quality === 'vague'` at `:358-368`. `scoreWorkInstruction` delegates to `scoreTaskInstruction` (`src/farmbench/engine/task-assignments.ts#scoreWorkInstruction`), so there is one grader.
- Seed-1 probe: a spray created with `instructionText: 'spray_guard F-001 wind<=10kph rain<=1mm ...'` produced `instructionAudits[0].vagueFlag === false`; the blank-ticket run produced no audit entry. `scoreSprayTicketInstruction` itself graded the same wording `specific` and `'do it'` as `vague` with reasons `too_short` and `no_stop_rule` (direct helper probe).
- `sprayTicketReworkHours` (`spray-ticket-terms.ts:201-217`) draws bounded vague-ticket rework hours on the seeded `spray.coverage` stream and is deterministic (documented in `tests/unit/engine/chunk-t10-ticket.test.ts`).

## What is broken or missing now

1. **The grade is a dead audit (F-05).** `instructionAudits` has writers (`src/farmbench/engine/task-assignments.ts:558-565`, `registry-work-orders.ts:361-368`, `registry/labor.ts:830`) and an invariant validator (`src/farmbench/engine/state/invariants-foundation.ts:511-530`), but no settlement consumer reads `vagueFlag` or `instructionAuditId` to change efficacy, complaints, cost, or hours (code-read across `src/farmbench/engine`). The seed-1 comparison probe showed the ticketed and blank runs produced identical complaints, standing, and violation kinds.
2. **The spray-specific grader is never called.** `scoreSprayTicketInstruction` and `sprayTicketReworkHours` have zero callers in `src/`; only `tests/unit/engine/chunk-t10-ticket.test.ts` exercises them. The live grader uses generic `scoreWorkInstruction` and never sees `effectData.stopRule`, so the "stop rule as a cutoff" contract in `spray-ticket-terms.ts:119-140` is not the one applied.
3. **Rework hours never post.** `sprayTicketReworkHours` is never converted into a labour or repair ledger entry, so vague wording is free at settlement.
4. **No agent-visible quality signal.** No tool returns the instruction grade or the vague flag for a completed spray, so the agent cannot learn that its wording mattered (or did not).

## Exact fixes

- In `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore`, read `order.instructionText`/`order.instructionAuditId`, call `scoreSprayTicketInstruction({ instructionText: order.instructionText ?? '', fieldId: order.fieldId, zoneId: order.zoneId, effectData })`, and fold `quality === 'specific'` into the `sprayCoverageEfficacy` base input at `:598-604` (e.g. a bounded specificity factor). Use `quality === 'vague'` to trigger `sprayTicketReworkHours` and post the hours at a published wage beside the chemistry posting at `:497-516`.
- Replace the generic `scoreWorkInstruction(rawInstruction)` call in `src/farmbench/tools/registry-work-orders.ts:367` with `scoreSprayTicketInstruction` when `operation === 'spray'`, so the stored `vagueFlag` reflects the stop-rule-aware grader.
- Add the grade and rework hours to `get_work_orders`/`get_spray_ticket_status` output so the persona can verify that precision paid.
