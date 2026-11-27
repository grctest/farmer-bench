# Stage 10 — Failure modes and recovery

**Verdict: Functional with noted gaps.**

## Evidence matrix

| Guard | Code / path | Behavior | Class |
|---|---|---|---|
| Overdue inspection | `infrastructure-assets.ts:410-461,1408-1418` | `INSPECTION_DEFECT` / failure stamps | S |
| Failed entrance / blocked work order | `infrastructureFieldGate:266-289`, scheduler sites | `FIELD_BLOCKED_BY_FIELD_ENTRANCE` + ids + repair tool | S |
| Housing/storage | `housing.ts:431-438`, `failedStorageSpoilageFactor:700-719` | entrance does not false-positive spoilage | S |
| Storm at cap | 40% cap live (`infrastructure-assets.ts:773-778`) but unreachable from events (ENT-01) | Gap | S |
| Lien-blocked sale | `lender.ts#lienSaleGuard` 16 sites | `SALE_REQUIRES_LIEN_RELEASE` | S |
| Rejected repair | `infrastructure.ts:253-310` | `PRECONDITION_FAILED` / `INSUFFICIENT_CASH`, no free condition/cash | S |

## Complete trace

- **Registry / codes**: `tools/tool-codes.ts#TOOL_RESULT_CODES`; domain rejections → `rejected`.
- **Handler / rollback**: early returns unchanged state.
- **Night caller**: failure leaves actionable repair notice.
- **Persistence / invariants**: bounded stamps validated.
- **Evidence class**: S; no runtime probe.
