# 85 Findings and fixes (ranked)

All fixes are proposals; no source was modified in this audit. Regressions are *proposed* scenarios (not run).

## T-01 — High — Blank/vague tickets book and run identically (still open)
- **Evidence (source-verified):** `extractSprayTicketFields` "blank tickets book and run untouched" (`spray-ticket-terms.ts:523-526`); strict gate only on opt-in (`registry-work-orders.ts:1838-1867`); default settlement differs only in drift odds (0.5/0.75 vs 1.5×) and stop-rule existence.
- **Exact fix:** in `createSprayWorkOrder` (`registry-work-orders.ts` ~1836), refuse `INCOMPLETE_TICKET` when `sprayTicketCompleteness(effect).complete===false` **unless** caller explicitly passes `ticketWaiver:true` (echoed in data); or make strict the run-config default (`runConfig.sprayTicketPolicy`). Keep QUEUED inventory path unchanged.
- **+ regression:** complete ticket (all 5 fields + confirmed readBack) books OK and settles at 0.5×.
- **− regression:** blank ticket ⇒ `INCOMPLETE_TICKET` with `missing:[mapRef,bufferM,stopRule,rateCardId,readBack]`, state unchanged (no order appended).

## T-02 — High — Instruction wording persisted but never consumed; dead drift/rework helpers
- **Evidence:** settlement call omits `instructionText` (`crop-operations.ts:1135`); `applySprayTicketDriftTerm`/`sprayTicketReworkHours` zero callers (grep, `spray-ticket-terms.ts:188-238`); strict booking ignores vague wording when fields complete.
- **Exact fix:** pass `instructionText: order.instructionText` in the `sprayTicketDriftMultiplier` call in `crop-operations.ts#applySprayWorkOrder`; route vague tickets through `sprayTicketReworkHours` (already seeded) as a scheduler hours debit; delete or wire `applySprayTicketDriftTerm`. In strict mode, also refuse when `scoreSprayTicketInstruction().quality==='vague'`.
- **+ regression:** specific wording + incomplete fields ⇒ multiplier 0.75 branch actually taken at settlement.
- **− regression:** empty wording + complete fields in strict mode ⇒ refusal/1.5×, not silent pass.

## T-03 — High — Ticket `bufferM` conflated with neighbour distance; buffer parity split
- **Evidence:** `work-order-planning.ts:449-454,519-520` (distance) vs `crop-interventions.ts:340-343` (setback) vs `crop-operations.ts:968-986` (label-only efficacy).
- **Exact fix:** remove `bufferM/buffer_m/buffer` from `distanceRaw` in `sprayLegalContextWithBuffer`; add separate `ticketBufferM` legal-context field consumed only as setback; make efficacy `driftFactor` use `effectData.bufferM ?? label.bufferM` like complaints.
- **+ regression:** ticket buffer 100m ≥ label 50m ⇒ fewer complaints *and* less deposit loss than label-only.
- **− regression:** ticket buffer 9999 with neighbour at 60m ⇒ label gate still blocks/refuses on true distance (no bypass).

## T-04 — Medium — `get_spray_stop_status` ignores booked tickets; silent false-safe without seed
- **Evidence:** `observability.ts:2708-2731`.
- **Exact fix:** accept `workOrderId`; default rule = that order's `effectData.stopRule`; return `UNKNOWN_ID`/`VALIDATION_ERROR` with enabling tool when neither order nor rule given; drop seed-undefined false-safe branch (return error with `enablingTool:'get_observation'`).
- **+ regression:** booked strict ticket + windy day ⇒ `breached:true` before activation.
- **− regression:** no order/no rule ⇒ specific error, not `breached:false`.

## T-05 — Medium — `strict:true` couples label-strict and ticket-strict
- **Evidence:** `strictPolicyFromInput` treats global `strict` as ticket-strict (`registry-work-orders.ts:125-141`); label context reads same flag (`work-order-planning.ts:447-448`).
- **Exact fix:** ticket strict only from `ticketPolicy:'strict'`/`strictTicketPolicy:true`; label strict only from `strictLabelMode`; echo the uncoupled interpretation in booking data. Add `ticketPolicy` to `SPRAY_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts:242`) so the closed schema admits it.
- **+ regression:** `strictLabelMode:true` alone books complete ticket without ticket-refusal; `ticketPolicy:'strict'` alone refuses incomplete ticket without label hardening.
- **− regression:** neither flag ⇒ advisory (current default) explicitly reported.

## T-06 — Medium — Read-back caller-asserted (any operator/day)
- **Evidence:** `parseSprayReadBack` (`spray-ticket-terms.ts:480-521`); completeness reads only `.confirmed`.
- **Exact fix:** when binding/operator known at booking, require `readBack.operatorId` ∈ {bound operator, owner} and `readBack.day === state.clock.day` (or ≤ booking day within same year); stamp validated readBack into effectData.
- **+ regression:** readBack by bound applicator on booking day ⇒ complete credit.
- **− regression:** readBack by stranger/future day ⇒ field counts missing, strict refuses.

## T-07 — Medium — Drift tolerance split 0.35 (booking) vs 0.25 (community)
- **Evidence:** `application-constraints.ts:33` vs `community.ts:775`; booking call omits tolerance (`field-work.ts:370`).
- **Exact fix:** single exported `DRIFT_RISK_TOLERANCE` used by all callers (remove community override or thread one run-config value); publish tolerance in `get_spray_stop_status`.
- **+ regression:** risk between 0.25-0.35 gives same verdict at booking and community read.
- **− regression:** risk above tolerance blocks with `enablingTool:'get_drift_risk'` (existing path preserved).

## T-08 — Medium — Strict pause recovery has no ticket-edit path
- **Evidence:** pause messages promise "raise cutoff then resume" (`scheduler/index.ts:1022-1024`); no editor for `effectData.stopRule` found.
- **Exact fix:** add `amend_work_order` (or `spray_field action=reticket`) that updates only ticket fields on a paused spray order, re-validating via `extractSprayTicketFields`, then allows resume.
- **+ regression:** paused-on-wind order reticketed with higher cutoff ⇒ `resume_work_order` proceeds same day.
- **− regression:** reticket on active/complete order ⇒ specific refusal, state unchanged.

## T-09 — Medium — Applicator skill does not affect spray execution
- **Evidence:** `workerSkillFactor` spray caller absent (harvest only, `crop-completion-harvest.ts:1255`); qualification binary (`scheduler/index.ts:341+`).
- **Exact fix:** multiply `sprayCoverageEfficacy` inputs by bounded skill factor for non-owner operators in `applySprayWorkOrder` (reuse `workerSkillFactor`), or document binary-only and remove skill from spray readouts.
- **+ regression:** skill 1.6 vs 0.6 applicator ⇒ measurably different efficacy at identical setup/weather.
- **− regression:** unqualified (no certs) still refused at activation.

## T-10 — Low — Dead spray audit lift (`sprayTicketsForAudit` uncalled)
- **Evidence:** def-only grep; `compileInspectionPacket` called without tickets (`registry/labor.ts:1852`).
- **Exact fix:** pass `sprayTicketsForAudit(state.workOrders)` at that call site.
- **+ regression:** packet shows complete/blank lift matching booked tickets. **−:** no spray orders ⇒ lift 0 (unchanged).

## T-11 — Low — §1 lat maps missing
- **Evidence:** `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` absent from `lat.md/*.md` glob (source-verified) though prompts cite them as the implementation map.
- **Exact fix:** restore those files or update every prompt §1 list to the present set.
- **+ regression:** glob finds all four. **−:** prompt citing a missing map ⇒ audit README flags it (this file).
