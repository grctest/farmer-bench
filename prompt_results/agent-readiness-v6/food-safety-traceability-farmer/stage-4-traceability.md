# Stage 4 — Traceability

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
Harvest/collection lots through `process_value_added_batch`, `get_value_added_status`, `file_log_entry`; source-lot identity, inherited withdrawal, origin completeness, lineage retention.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | processing/status tools registered once. | source-verified |
| Reachable | requires a source lot and processing line. | source-verified |
| Executed | `processValueAddedBatch` mints `processed_*` output with `processedFromLotId`. | source-verified |
| Effective | `traceabilityComplete` checks origin chain; withdrawal inherited. | source-verified — M-37-2 residual |
| Observable/recoverable | batch status exposes source lot and withdrawal tick. | source-verified |
| Settled/durable | batch and lot persist with lineage marker. | source-verified |
| Repeatable/economical | second batch keeps distinct lot id. | source-verified |

## Complete trace
- **Tool/action and schema:** `process_value_added_batch`, `get_value_added_status`, `file_log_entry`.
- **Handler:** `tools/registry/value-added-processing.ts` entries.
- **Engine mutation:** `value-added-processing.ts#processValueAddedBatch` mints output lot (`:751-765`) with `processedFromLotId`.
- **Scheduler/Night caller:** none for lineage write.
- **Persisted state/invariants:** `traceabilityComplete:310` accepts seed lot, processed-from id, harvest report or origin.
- **Observation/alert:** status tool reads batch lineage.
- **Ledger/NAV:** processing cost posted once.
- Exact symbols: src/farmbench/engine/value-added-processing.ts#processValueAddedBatch / #sourceWithdrawalUntilTick:397 / #finishedGoodSaleGate:417 / #gradedLotSaleGate:332; src/farmbench/engine/food-safety.ts#traceabilityComplete:310 / #processedProductResiduePossible:49.

## Positive path
Process a raw lot into a finished good; assert lineage and inherited withdrawal on the output lot.

## Negative / guard path
Attempt to sell a lot with no origin; assert `TRACEABILITY_INCOMPLETE` (prefix-gated residual: M-37-2).

## Findings raised in this stage
M-37-2 (Low residual).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
