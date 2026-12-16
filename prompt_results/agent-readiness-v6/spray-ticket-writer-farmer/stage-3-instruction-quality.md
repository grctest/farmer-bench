# Stage 3 — Instruction quality

**Verdict: partially functional.** A score exists and can refuse a strict booking, but it is not persisted and not consumed by settlement; the rework-hours helper is dead.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `instructionText` is an optional `spray_field` argument | source-verified |
| Reachable | pass | no extra prerequisite | source-verified |
| Executed | partial | `scoreSprayTicketInstruction` only runs in strict policy; the score is returned to the refusal but never stored | source-verified |
| Effective | partial | wording quality does not reach drift odds: at settlement `sprayTicketDriftMultiplier` is called with `fieldId`/`effectData` only (`crop-operations.ts:1204`), so `instructionText` is absent | source-verified |
| Observable | pass | strict refusal names `INCOMPLETE_TICKET` and missing fields | source-verified |
| Settled/durable | partial | completeness (fields, read-back flag) is persisted; wording is not | source-verified |

## Trace

- Handler: `createSprayWorkOrder` strict branch (`registry-work-orders.ts:1919-1935`).
- Scoring: `scoreSprayTicketInstruction` → `scoreTaskInstruction` (`task-assignments.ts`) with `kind: 'spray_guard'`, target zone/field, stop rule serialised by `formatSprayStopRule`.
- Settlement consumer: `sprayTicketDriftMultiplier` (`spray-ticket-terms.ts:167`) called at `crop-operations.ts:1204`; it sees only completeness and an empty instruction.
- Dead helper: `sprayTicketReworkHours` (220) has no production caller.
- Audit consumer: `sprayTicketsForAudit`/`sprayTicketAuditLift` feed `labour-management.ts:437` verification credit.
- Ledger/NAV: none directly.

## Notes

- SW-4: ticket completeness is the only quality signal that reaches settlement; wording quality is a strict-mode booking gate with no persisted record.
- SW-3: vague tickets raise drift odds through `VAGUE_HOURS_MULTIPLIER` (1.5), but the seeded rework-hours cost is never applied.
