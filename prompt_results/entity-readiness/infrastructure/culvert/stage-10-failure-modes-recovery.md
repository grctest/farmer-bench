# Stage 10 — Failure modes and recovery

**Verdict: Functional with noted gaps.**

## Evidence matrix

| Guard | Code / path | Behavior | Class |
|---|---|---|---|
| Overdue inspection | `infrastructure-assets.ts:410-461,1408-1418` | `INSPECTION_DEFECT` / failure stamps; specific | S |
| Failed asset / blocked field | `infrastructureFieldGate:266-289`, scheduler sites | `FIELD_BLOCKED_BY_CULVERT` + ids + repair tool | S |
| Housing/storage capacity | `housing.ts:431-438`, `failedStorageSpoilageFactor:700-719` | culvert does not false-positive spoilage | S |
| Storm at cap | 40% cap live (`infrastructure-assets.ts:773-778`) but unreachable from event caller (CUL-01) | Gap | S |
| Lien-blocked sale | `lender.ts#lienSaleGuard` 16 call sites | `SALE_REQUIRES_LIEN_RELEASE` | S |
| Rejected repair | `infrastructure.ts:253-310` | `PRECONDITION_FAILED` / `INSUFFICIENT_CASH`; no free condition or cash | S |

## Complete trace

- **Registry / availability**: codes registered in `tools/tool-codes.ts`; domain rejections → `rejected`.
- **Handler / rollback**: early returns use unchanged state.
- **Night caller**: failure leaves actionable repair notices.
- **Persistence / invariants**: bounded stamps validated.
- **Evidence class**: S; no runtime probe.
