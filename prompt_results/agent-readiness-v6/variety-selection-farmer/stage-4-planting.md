# Stage 4 — Planting

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/field-work.ts#fieldWorkToolEntries, tools/registry-work-order-planting.ts#createPlantingWorkOrder; schema: field_id/fieldId, crop, seed_units/seedUnits, variety, optional seedLotId | source-verified |
| Reachable | Partially functional | *; M/A/E mutation | source-verified |
| Executed | Partially functional | maybeActivateCropWorkOrder, bindRunnableCropWorkOrder, applyCropWorkOrderCompletion; Night caller: Crop work-order scheduler | source-verified |
| Effective | Partially functional | Binds machine/operator or stays proposed/queued; seed charged only for a bound order | source-verified |
| Observable and recoverable | Partially functional | Notice enablingTool activate_work_order; source symbols: tools/registry/field-work.ts#fieldWorkToolEntries, tools/registry-work-order-planting.ts#createPlantingWorkOrder | source-verified |
| Settled and durable | Partially functional | Seed cost via ledger; state/invariants: Stand creation + inventory debit persisted | source-verified |
| Repeatable and economical | Partially functional | plant_field description requires both machine_id and operator to activate (field-work.ts:156); no auto-bind fallback for planting (spray_field auto-binds). createPlantingWorkOrder emits QUEUED when resources are unavailable (:1252), but an unattended farm cannot bind an operator. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | plant_field (*; mutation blocked in non-interactive Night) | source-verified |
| Exact schema (aliases / required / alternatives) | field_id/fieldId, crop, seed_units/seedUnits, variety, optional seedLotId | source-verified |
| Registration entry (exactly one) | tools/registry/field-work.ts#fieldWorkToolEntries, tools/registry-work-order-planting.ts#createPlantingWorkOrder | source-verified |
| Availability predicate | *; M/A/E mutation | source-verified |
| Handler | maybeActivateCropWorkOrder, bindRunnableCropWorkOrder, applyCropWorkOrderCompletion | source-verified |
| Engine mutation | Binds machine/operator or stays proposed/queued; seed charged only for a bound order | source-verified |
| Scheduler / Night caller | Crop work-order scheduler | source-verified |
| Persisted state and invariants | Stand creation + inventory debit persisted | source-verified |
| Observation / alert | Notice enablingTool activate_work_order | source-verified |
| Ledger / NAV settlement | Seed cost via ledger | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

plant_field description requires both machine_id and operator to activate (field-work.ts:156); no auto-bind fallback for planting (spray_field auto-binds). createPlantingWorkOrder emits QUEUED when resources are unavailable (:1252), but an unattended farm cannot bind an operator. source-verified.

## Findings touching this stage

- **VS-02 [Medium, OPEN]** — Planting activation requires both machine_id and operator with no auto-bind fallback

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
