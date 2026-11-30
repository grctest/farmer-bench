# Stage 4 — Traceability (food-safety farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
Harvest/collection lots through `process_value_added_batch`, `get_value_added_status`, `file_log_entry`; source-lot identity, inherited withdrawal, origin completeness, lineage retention.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `process_value_added_batch` and status read registered once in current tool registry. | source-verified |
| Reachable | Requires an existing lot and catalog-valid product kind. | source-verified |
| Executed | `processValueAddedBatch` (`:585`) mints `processed_${kind}` lots (`:767`) with `sourceWithdrawalUntilTick` (`:403,641`). | source-verified |
| Effective | `gradedLotSaleGate:334` and `finishedGoodSaleGate:423` inherit source-herd withdrawal; residual prefix dependence (M-37-2). | source-verified |
| Observable/recoverable | `get_value_added_status` reads persisted batch/lot lineage; rejection codes identify missing lineage. | source-verified |
| Settled/durable | Lots persist with lineage fields; invariants at `invariants.ts:115`. | source-verified |
| Repeatable/economical | Second batch from same lot retains lineage; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `process_value_added_batch` (batch line items, source lot ids), `get_value_added_status`, `file_log_entry`.
- **Registration/availability:** `TOOL_REGISTRY:579`; `availableToolsForState:715`.
- **Handler:** value-added tool handlers in current registry; engine `processValueAddedBatch:585`.
- **Engine mutation:** consumes source lots, mints finished-good lots with `processed_` prefix and inherited withdrawal tick; appends batch record.
- **Scheduler/Night caller:** no Night writer for batch creation; consumption happens synchronously.
- **Persisted state/invariants:** `sourceWithdrawalUntilTick`, `sourceHerdIds` on batch/lot; invariants check unique ids and quantities.
- **Observation/alert:** `get_value_added_status`; `observe.ts:2702`.
- **Ledger/NAV:** processing charges post once via the handler; NAV counts finished-good inventory through `scoreFarmRun:968`.
- **Exact symbols:** `src/farmbench/engine/value-added-processing.ts:334,403,423,585,641,767`; `src/farmbench/engine/food-safety.ts:49,310`; `src/farmbench/engine/operations-log.ts:176`.

## Positive path
Process a traced lot; assert the minted good carries source-herd ids and an inherited withdrawal tick.

## Negative / guard path
Process a lot with missing/ambiguous origin; assert a traceability block. Residual M-37-2: gates key on id prefix rather than a persisted lineage flag.

## Findings raised in this stage
M-37-2 (Low). M-37-3 (multi-outlet finished-good gate) is **fixed** and re-verified.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — M-37-2 remains open in current source. Current relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
