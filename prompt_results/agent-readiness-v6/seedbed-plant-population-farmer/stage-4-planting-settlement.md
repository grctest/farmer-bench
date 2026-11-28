# Stage 4 — Planting settlement

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry-work-order-planting.ts, tools/registry-work-orders.ts, tools/registry-work-order-zones.ts, tools/registry-work-order-activation.ts; schema: activation via explicit resources or queue | source-verified |
| Reachable | Partially functional | proposed/queued/active/reserved states | source-verified |
| Executed | Partially functional | maybeActivateCropWorkOrder, bindRunnableCropWorkOrder, activateOperationWorkOrder, applyCropWorkOrderCompletion, createCropStand (engine/phenology.ts); Night caller: Crop scheduler + zone fanout | source-verified |
| Effective | Partially functional | Seed charged only for a bound order; inventory debit and stand creation post once | source-verified |
| Observable and recoverable | Partially functional | Notice enablingTool activate_work_order; source symbols: tools/registry-work-order-planting.ts, tools/registry-work-orders.ts, tools/registry-work-order-zones.ts, tools/registry-work-order-activation.ts | source-verified |
| Settled and durable | Partially functional | Seed cost + completion ledger; state/invariants: Stand persisted; inventory/cash once | source-verified |
| Repeatable and economical | Partially functional | Work-order queueing and seed-charge gating are live (registry-work-order-planting.ts:1252-1272). createCropStand is called in crop-completion.ts:1012 and crop-zones.ts:497; no explicit invariant asserts plant-effect parity between the full-field and zone paths (SP-04). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | plant_field with machine_id/machineId and operator/operatorId | source-verified |
| Exact schema (aliases / required / alternatives) | activation via explicit resources or queue | source-verified |
| Registration entry (exactly one) | tools/registry-work-order-planting.ts, tools/registry-work-orders.ts, tools/registry-work-order-zones.ts, tools/registry-work-order-activation.ts | source-verified |
| Availability predicate | proposed/queued/active/reserved states | source-verified |
| Handler | maybeActivateCropWorkOrder, bindRunnableCropWorkOrder, activateOperationWorkOrder, applyCropWorkOrderCompletion, createCropStand (engine/phenology.ts) | source-verified |
| Engine mutation | Seed charged only for a bound order; inventory debit and stand creation post once | source-verified |
| Scheduler / Night caller | Crop scheduler + zone fanout | source-verified |
| Persisted state and invariants | Stand persisted; inventory/cash once | source-verified |
| Observation / alert | Notice enablingTool activate_work_order | source-verified |
| Ledger / NAV settlement | Seed cost + completion ledger | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Work-order queueing and seed-charge gating are live (registry-work-order-planting.ts:1252-1272). createCropStand is called in crop-completion.ts:1012 and crop-zones.ts:497; no explicit invariant asserts plant-effect parity between the full-field and zone paths (SP-04). source-verified.

## Findings touching this stage

- **SP-04 [Low, OPEN]** — No invariant asserts plant-effect parity across zone fanout

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
