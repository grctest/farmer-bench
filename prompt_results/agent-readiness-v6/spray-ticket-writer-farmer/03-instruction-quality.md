# 85 Stage 3 — Instruction quality

Gate: **Fail**. Wording is scored at booking (advisory/strict-completeness only), persisted and audited — but has **no live settlement consumer**. A stored grade with no consumer is not an implemented loop (prompt §3.3).

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Public surface | `spray_field` `instructionText` arg | `registry-work-orders.ts:1847-1849` |
| Scorer | `scoreSprayTicketInstruction` → `scoreTaskInstruction(kind:'spray_guard')`; strict adds `INCOMPLETE_TICKET` only for missing precision fields, **not** for vague wording | `spray-ticket-terms.ts:134-161`; `task-assignments.ts:371-399` |
| Persisted | `WorkOrderState.instructionText` + `instructionAuditId` + audit row (`vagueFlag` via `scoreWorkInstruction`, non-critical kind) | `registry-work-orders.ts:1084-1101`; `scheduler/work-orders.ts:401-403` |
| Settlement consumer | **none for wording.** `sprayTicketDriftMultiplier` supports `instructionText`, but the live caller omits it | `crop-operations.ts:1135-1138` |
| Dead helpers | `applySprayTicketDriftTerm`, `sprayTicketReworkHours` — definition only, zero callers in `src/` (grep-verified) | `spray-ticket-terms.ts:188-238` |
| Observation | audit `vagueFlag` persisted; no spray-specific consumer found | ibid. 1094-1101 |

## Derivation (source-verified arithmetic)

In `applySprayWorkOrder`, `sprayTicketDriftMultiplier({fieldId, effectData})` ⇒ `instructionText=undefined` ⇒ `scoreSprayTicketInstruction` scores `''` ⇒ `too_short` (+`no_stop_rule` if absent) ⇒ `quality:'vague'` ⇒ multiplier branches:
- complete+readBack ⇒ 0.5; complete-only ⇒ 0.75 (the "instruction specific" branch is unreachable at settlement);
- otherwise vague ⇒ `VAGUE_HOURS_MULTIPLIER = 1.5` (`task-assignments.ts:198`), i.e. vague wording *multiplies complaint probability* by 1.5 regardless of what the agent wrote.

So completeness (fields) prices, wording does not. Even in strict booking, a complete-fields ticket with empty/vague wording passes (score returned with `complete:true`, no code) — `spray-ticket-terms.ts:150-152`.

→ Finding T-02 (High).
