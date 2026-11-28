# Stage 4 — Tillage interaction

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry-work-orders.ts#createOperationWorkOrder + field-work registry; schema: operation=till binds through activate_work_order; no till_field tool | source-verified |
| Reachable | Partially functional | M/A/E mutation | source-verified |
| Executed | Partially functional | TILLAGE_POLICIES/tillagePolicyFor (engine/tillage-policy.ts), applyFieldOperationCompletion (engine/crop-operations.ts); Night caller: Scheduler via createOperationWorkOrder | source-verified |
| Effective | Partially functional | Residue, erosion, fuel/wear, compaction relief; no-till refusal | source-verified |
| Observable and recoverable | Partially functional | Observed field state; source symbols: tools/registry-work-orders.ts#createOperationWorkOrder + field-work registry | source-verified |
| Settled and durable | Partially functional | Fuel/wear ledger posting; state/invariants: Field residue/compaction persisted | source-verified |
| Repeatable and economical | Partially functional | The public path is a work order bound via activate_work_order, not an invented till_field tool; fuel/wear and residue/compaction settle once through applyFieldOperationCompletion. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | set_tillage_system (M/A/E), start_work_order operation=till (M/A/E), activate_work_order | source-verified |
| Exact schema (aliases / required / alternatives) | operation=till binds through activate_work_order; no till_field tool | source-verified |
| Registration entry (exactly one) | tools/registry-work-orders.ts#createOperationWorkOrder + field-work registry | source-verified |
| Availability predicate | M/A/E mutation | source-verified |
| Handler | TILLAGE_POLICIES/tillagePolicyFor (engine/tillage-policy.ts), applyFieldOperationCompletion (engine/crop-operations.ts) | source-verified |
| Engine mutation | Residue, erosion, fuel/wear, compaction relief; no-till refusal | source-verified |
| Scheduler / Night caller | Scheduler via createOperationWorkOrder | source-verified |
| Persisted state and invariants | Field residue/compaction persisted | source-verified |
| Observation / alert | Observed field state | source-verified |
| Ledger / NAV settlement | Fuel/wear ledger posting | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

The public path is a work order bound via activate_work_order, not an invented till_field tool; fuel/wear and residue/compaction settle once through applyFieldOperationCompletion. source-verified.

## Findings touching this stage

- **CT-01 [Medium, OPEN]** — Trafficability gate is not uniform across field operations

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
