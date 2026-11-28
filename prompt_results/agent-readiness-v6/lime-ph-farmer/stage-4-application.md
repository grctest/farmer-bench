# Stage 4 — Application

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/inputs.ts + tools/registry/field-work.ts#fieldWorkToolEntries; schema: field_id/fieldId, tonsPerAcre/rate aliases, optional zoneId/zones/spreaderId, machine/operator | source-verified |
| Reachable | Partially functional | inputs/crop domain; M/A/E | source-verified |
| Executed | Partially functional | createLimeWorkOrder, applyLimeWorkOrder (engine/crop-operations.ts), applyLime (engine/soil.ts), maybeActivateCropWorkOrder, bindRunnableCropWorkOrder; Night caller: Work-order scheduler | source-verified |
| Effective | Partially functional | Inventory reservation, queueing, spreader capability, soil mutation | source-verified |
| Observable and recoverable | Partially functional | Notice enablingTool activate_work_order; source symbols: tools/registry/inputs.ts + tools/registry/field-work.ts#fieldWorkToolEntries | source-verified |
| Settled and durable | Partially functional | Lime cost + completion ledger; state/invariants: Lime seam + soil ph persisted | source-verified |
| Repeatable and economical | Partially functional | applyLimeWorkOrder settles inventory debit and soil mutation once; applyLime writes persisted pH. soilClassYieldMultiplier is a separate fixed ceiling from phQualityFactor. Caller rates are accepted without completed-test cross-check (LP-03). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | order_input (M/A/E), apply_lime (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | field_id/fieldId, tonsPerAcre/rate aliases, optional zoneId/zones/spreaderId, machine/operator | source-verified |
| Registration entry (exactly one) | tools/registry/inputs.ts + tools/registry/field-work.ts#fieldWorkToolEntries | source-verified |
| Availability predicate | inputs/crop domain; M/A/E | source-verified |
| Handler | createLimeWorkOrder, applyLimeWorkOrder (engine/crop-operations.ts), applyLime (engine/soil.ts), maybeActivateCropWorkOrder, bindRunnableCropWorkOrder | source-verified |
| Engine mutation | Inventory reservation, queueing, spreader capability, soil mutation | source-verified |
| Scheduler / Night caller | Work-order scheduler | source-verified |
| Persisted state and invariants | Lime seam + soil ph persisted | source-verified |
| Observation / alert | Notice enablingTool activate_work_order | source-verified |
| Ledger / NAV settlement | Lime cost + completion ledger | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

applyLimeWorkOrder settles inventory debit and soil mutation once; applyLime writes persisted pH. soilClassYieldMultiplier is a separate fixed ceiling from phQualityFactor. Caller rates are accepted without completed-test cross-check (LP-03). source-verified.

## Findings touching this stage

- **LP-03 [Medium, OPEN]** — Caller-authored target/buffer pH and rates are not bound to a completed soil test

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
