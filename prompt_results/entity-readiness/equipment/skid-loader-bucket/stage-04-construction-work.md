# Stage 4 — Construction work enabled (`skid_loader_bucket`)

**Stage verdict: Partially functional (source-verified; SLB-01).**

## Full trace

| Gate | Evidence |
|---|---|
| Tool/action | `start_work_order` (order 10, action `start`, domain scheduler) with `operation: 'construct'`, `structureId`, optional `requiredAttachmentId`/`attachmentKind`; `activate_work_order` binds machine/operator. |
| Schema/registration | Generated closed schema for `start_work_order` (`input-schema-fallbacks.json`) admits `structureId`, `operation`, `machineId`, `attachmentId`, `hours`, `acres`, `trafficOverride` but **not** `requiredAttachmentId`/`attachmentKind`; validator uses closed schema (`tool-validation.ts:54-71`, `registry.ts:824-829`). Handler reads both missing keys (`registry-work-orders.ts:320-332`). **SLB-01.** |
| Availability | `construct` is in `WORK_ORDER_OPERATIONS` (`engine/scheduler/work-orders.ts:32`); specialty `machine_operator` (`scheduler/index.ts:252`). |
| Handler/execution | `createOperationWorkOrder` stamps a `construct_structure` effect with the fixed `CONSTRUCT_CONDITION_GAIN_PCT` (10) and ignores caller `conditionGain` (`registry-work-orders.ts:304-333`). Activation re-validates with `machineCapabilityVerdict` (`scheduler/index.ts:894-899`). |
| Engine mutation | On completion `createSchedulerSystem` calls `applyFieldOperationCompletion` (`scheduler/index.ts:2119-2158`), which routes `construct` to `applyStructureConstruction` (`crop-operations.ts:1211-1219`). That helper raises structure condition by 10, recomputes resale from the stable basis, stamps `lastConstructWorkOrderId`, `constructReady`, machine id and day (`infrastructure-assets.ts:940-1008`). Idempotent on `lastConstructWorkOrderId` (`:968-979`). |
| Scheduler/Night | Live dispatch path above; no separate Night caller required for the condition write. |
| Persisted state/invariants | Structure condition 0..100 and resale recomputed once; machine id stamped on structure; invariants check work-order machine/operator binding (`invariants.ts:709-712`). |
| Observation/alert | Rejection data names `enablingTool: configure_machine`/`buy_machine`; structure condition is readable via infrastructure observations. |
| Ledger/NAV | No cash is posted by `applyStructureConstruction` (comment `:561`); the resulting structure condition/resale flows into scoring structure bucket (`scoring.ts#environmentalQualityBreakdown`). |
| Exact symbols | `registry-work-orders.ts#createOperationWorkOrder`, `infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` (`:89`), `#applyStructureConstruction`, `machine-capability.ts#machineCapabilityVerdict` (`:347-386`), `crop-operations.ts#applyFieldOperationCompletion`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| A construct order bound to the attachment changes structure condition by 10 | source-verified | Live chain start_work_order → scheduler completion → `applyStructureConstruction`; gain is the published constant, not caller-controlled. |
| Idempotent on `lastConstructWorkOrderId` | source-verified | `infrastructure-assets.ts:968-979` returns `applied: false` when the id matches. |
| Non-construction job refused | source-verified | Capability catalog requires `construct`; a non-construct operation is rejected by `machineCapabilityVerdict` capability checks (`machine-capability.ts:326-332, 557-568`). |
| Attachment-specific job refused | **gate unreachable from public tool** | `machineCapabilityVerdict` enforces `requiredAttachmentId`/`attachmentKind` (`:347-386`) but the dispatcher's closed `start_work_order` schema rejects those keys, so a native caller cannot scope a job to the bucket. SLB-01. |

**Findings:** SLB-01 (High). **Regressions:** positive — schema amended, bucket-scoped job accepts only the bucket and raises structure condition by 10 exactly once on replay; negative — a blade-bound order for a bucket-scoped job returns `IMPLEMENT_INCOMPATIBLE` and leaves structure condition unchanged.
