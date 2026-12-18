# Stage 3 — Instruction quality

**Stage verdict: Partial.** Instruction wording is scored, persisted on the work order and in an audit row, and has one live indirect consumer (schedulable-crew `clarityFactor` from the day's vague-audit share). It is **not** passed into spray settlement: the drift multiplier at completion carries no `instructionText`, so wording quality does not change drift odds, rework, efficacy or cost there. Ticket **completeness** (field presence) is the only grade that reaches live spray settlement, and it only prices drift complaints and stop breaches — it is not an efficacy or booking lever (T-01).

**Audit frame:** seed 1 (recorded, not executed); `standard` ruleset; default owner-only opening; 365-day / 1,460-tick horizon, 4 phases/day. **Runtime behavior not re-probed.**

## Evidence matrix

| Concern | Public tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Worded instruction | `spray_field` `instructionText`/`instruction` (also used by `assign_task`, `verify_field`) | field-work / scheduler / labor entries; admitted via COMMON arg keys | `createOperationWorkOrder` trims input, caps at `FOUNDATION_EFFECT_WHITELISTS.maxInstructionTextLength`, scores with `scoreWorkInstruction` | sets `order.instructionText` + `instructionAuditId`; appends `state.instructionAudits[]` row with `vagueFlag` | `capacityResourcesForState` reads today's audits → `clarityFactor`; scheduler shares budget | `order.instructionText`, `instructionAuditId`, `state.instructionAudits`; validated by `assertWorkOrders`/`invariants-foundation.ts` | `readiness` and audit views | no direct posting | `registry-work-orders.ts:1239-1312`; `engine/scheduler/capacity.ts:359-371` | source-verified |
| Wording scorer | n/a (pure) | n/a | `scoreTaskInstruction` → `specific`/`vague` with reasons `too_short`, `no_target`, `no_stop_rule` | none | called inside drift multiplier and workbook audit | none | none | none | `engine/task-assignments.ts#scoreTaskInstruction:373-401`, `#scoreWorkInstruction:408-415` | source-verified |
| Ticket completeness grade | mapRef/bufferM/stopRule/rateCardId/readBack | n/a (pure) | `sprayTicketCompleteness` counts present fields; read-back counts only when `confirmed === true` | none | consumed at completion in `applySprayWorkOrder` | order effectData fields | audit lift via `sprayTicketsForAudit`/`sprayTicketAuditLift` | drift/rework/stop pricing (see stages 4-5) | `engine/spray-ticket-terms.ts#sprayTicketCompleteness:64-101`, `#sprayTicketsForAudit:350-367`, `#sprayTicketAuditLift:370-396` | source-verified |
| Strict-mode score | `ticketPolicy:'strict'` (proxy arg) | `registry-work-orders.ts:2082` | `scoreSprayTicketInstruction(policy:'strict')` → `INCOMPLETE_TICKET` when fields missing | none on reject | n/a | `strictTicketPolicy` stamp on success | rejection names missing fields + enablingTool | none | `spray-ticket-terms.ts#scoreSprayTicketInstruction:132-159`; `registry-work-orders.ts:2090-2110` | source-verified |
| Settlement consumption of wording | n/a | n/a | `sprayTicketDriftMultiplier({fieldId, effectData})` is called with **no** instructionText at completion | adjusts complaint probability only | scheduler completion → `applySprayWorkOrder` | reads effectData tickets; persisted wording unused | none | complaint debit (see stage 4) | `engine/crop-operations.ts:1224-1227`; `spray-ticket-terms.ts#sprayTicketDriftMultiplier:167-183` | source-verified |

## Complete trace

**Exposed / reachable.** Wording is accepted on the same `spray_field` call through `instructionText` or `instruction`; `createOperationWorkOrder` trims it, rejects over-length with `VALIDATION_ERROR(field:'instructionText')`, and attaches both an order-level `instructionText`, an `instructionAuditId`, and a bounded audit row whose `vagueFlag` is `scoreWorkInstruction(rawInstruction).quality === 'vague'` (`registry-work-orders.ts:1239-1312`). `assertWorkOrders` and `invariants-foundation.ts` validate the ids and flag type. **source-verified.**

**Executed / effective — what wording actually changes.** The only live consumer found is `capacityResourcesForState`: it averages the day's `instructionAudits` vague share into `clarityFactor = 1 / (1 + vagueShare × (VAGUE_HOURS_MULTIPLIER − 1))`, which reduces schedulable crew hours (`capacity.ts:359-371`; `VAGUE_HOURS_MULTIPLIER = 1.5`, `task-assignments.ts:197`). This is an indirect capacity friction, not a spray-specific effect. **source-verified.** The `verify_field` path (`scheduler.ts:903-922`) also attaches wording to a verification work order with its own audit row, but that is a verification tool, not the spray ticket. **source-verified.**

**What wording does NOT change.** At completion, `applySprayWorkOrder` calls `sprayTicketDriftMultiplier({ fieldId: order.fieldId, effectData })` (`crop-operations.ts:1224-1227`). `instructionText` is not among its inputs. Inside the multiplier, the fallback `scoreSprayTicketInstruction(input)` therefore receives `instructionText: undefined` → `''` (`spray-ticket-terms.ts:177`, `:139-145`), which `scoreTaskInstruction` marks `too_short`/`no_stop_rule` → `vague`. The practical consequence:

- A **complete** ticket returns 0.5 (with confirmed read-back) or 0.75 (without), regardless of wording.
- A **blank/incomplete** ticket returns `VAGUE_HOURS_MULTIPLIER = 1.5` because the empty fallback instruction is vague.

So the settlement grade is driven entirely by **field presence/completeness**, not by the operator's wording. A verbose, beautifully worded but field-incomplete ticket is treated identically to a blank one at spray settlement (N-04, Medium). **source-verified.**

**Completeness vs wording — which one pays.** Completeness changes drift-complaint probability (stage 4) and whether a stop rule exists to price a breach (stage 5). It does **not** change agronomic efficacy: the spray efficacy drift factor uses the label buffer, not the ticket buffer (`crop-operations.ts:1038-1056`), and `sprayCoverageEfficacy` (`:1081-1087`) receives no ticket-derived input. This is the core of T-01: the persona's documentation edge is a pricing modifier on probabilistic complaints, not a booking or execution advantage. **source-verified.**

**Dead grading helpers.** `applySprayTicketDriftTerm` (`:186-213`) and `sprayTicketReworkHours` (`:220-236`) have no production caller (grep across `src/` finds only their definitions). `lat.md/compliance-trade.md:45` names `applySprayTicketDriftTerm` as a live charging path. `sprayRainWashoffFactor` (`crop-interventions.ts:304-322`) is likewise uncalled. This is T-04 (Low): documentation/helper drift, not a broken live loop. **source-verified + committed-artifact.**

**Audit lift is a proxy, not a settlement.** `sprayTicketsForAudit` and `sprayTicketAuditLift` (`:350-396`) compute a `lift = complete − blank` used by `labour-management.ts:437` and the committed `v6-spray-ticket-strict-mode-farmer` lens. That lens patches `verification.traceabilityCreditCents` to 60,000 vs 0 directly (`lifecycle-drivers-environmental.ts#verificationLens:649-666`, lens at `:1717-1726`), so it does not exercise the ticket mechanic. **source-verified.**

**Settled/durable / repeatable.** No wording-specific ledger entry exists; the only cash consequence is downstream complaint/stop pricing keyed by order id (single-shot notice ids). No runtime probe was run.

## Stage findings

- **T-01 (High)** — completeness is a drift/stop price modifier, never a booking or efficacy gate; strict mode is a proxy.
- **N-04 (Medium)** — persisted instruction wording is not consumed by spray settlement.
- **T-04 (Low)** — dead graded helpers (`applySprayTicketDriftTerm`, `sprayTicketReworkHours`) and uncalled `sprayRainWashoffFactor`; docs overstate them.

## Evidence labels

**source-verified** = current `src/` read; **committed-artifact** = `lat.md` claims; **runtime-probed** = none; **historical** = none material.
