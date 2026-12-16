# Stage 4 - Traceability

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `process_value_added_batch`, `get_value_added_status`, `file_log_entry` |
| Reachable | Pass - raw lot, line, capacity |
| Executed | Pass (source) - batch record and output lot |
| Effective | Pass (source) - source-lot identity and withdrawal inherited |
| Observable/recoverable | Pass - batch/line status |
| Settled/durable | Pass (source) - lineage retained across sale |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Batch consumes unit-aware quantity | `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | SV |
| Withdrawals probe the consumed lot's source herd | same function; `#matchingWithdrawalActive` | SV |
| Finished-good gate blocks spoiled lots | `#finishedGoodSaleGate` | SV |
| Post-harvest lineage and grade stamps | `src/farmbench/engine/postharvest.ts#processHarvestLot`, `#postharvestProduceGrade` | SV |

## Trace

- Tool: process batch/status.
- Availability: raw lot, line capacity.
- Handler mutation: consumes raw lot, mints output lot with batch record.
- Night: shelf-life haircut.
- Persisted state: batch ids with high-water mark.
- Observation: status.
- Ledger/NAV: labour + output inventory.
- Rejection/recovery: zero-quantity or already-processed refused.

## Notes

Processed output carries provenance so a sale cannot remove live head twice.
