# Stage 10 — Failure modes and recovery

**Verdict: Functional with noted gaps.**

## Evidence matrix

| Guard | Code / path | Behavior | Class |
|---|---|---|---|
| Overdue inspection | `infrastructure-assets.ts#inspectInfrastructureAsset`, night risk at `1408-1418` | `INSPECTION_DEFECT` or defect stamps; no hidden state | S |
| Failed asset / blocked field | `infrastructureFieldGate:266-289`, scheduler call sites | `FIELD_BLOCKED_BY_<KIND>` with ids and `repair_infrastructure_asset` | S |
| Lost housing/storage capacity | `failedInfrastructureKinds` in `housing.ts:431-438`, `failedStorageSpoilageFactor:700-719` | Specific `PASTURE_ASSET_FAILED` / spoilage factor; ditch affects drainage, not these kinds | S |
| Raised spoilage | bin/silo only (`infrastructure-assets.ts:711-718`) | No ditch false positive | S |
| Storm damage at cap | `applyStructureWeatherDamage` caps 40% (`773-778`) | Live cap present; unreachable for ditch from event caller (INF-01) | S |
| Lien-blocked sale | `lender.ts#lienSaleGuard` call sites | `SALE_REQUIRES_LIEN_RELEASE`, no cash | S |
| Rejected repair | `infrastructure.ts:253-310` | `PRECONDITION_FAILED` / `INSUFFICIENT_CASH`; no condition or cash minted | S |

## Complete trace

- **Registry / availability**: codes in `tools/tool-codes.ts#TOOL_RESULT_CODES`; domain rejections mapped to `rejected`.
- **Handler / rollback**: all rejection paths return unchanged state.
- **Night caller**: failure path always leaves an actionable repair notice.
- **Persistence / invariants**: `assertInfrastructureState` bounds every persisted stamp.
- **Recovery**: agent can inspect, repair with cash, or complete a construct work order; gates clear when `failed:false`.
- **Evidence class**: S; no runtime probe.
