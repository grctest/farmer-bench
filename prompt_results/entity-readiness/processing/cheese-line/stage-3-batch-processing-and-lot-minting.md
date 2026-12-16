# Stage 3: Batch processing and lot minting

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `process_value_added_batch` | `src/farmbench/tools/registry/value-added-processing.ts` |
| Reachable | Installed line, matching raw lot, capacity left, cash for costs | `value-added-processing.ts:894-1031` |
| Executed | Consumes the lot and mints `processed_cheese` with `VAL-LOT-…`/`VAL-BATCH-…` ids | `:1050-1131` |
| Effective | Output kg = `floor(consumedKg × 0.11 × 1000)/1000`; caller cannot set quantity or price | `:1011-1018` |
| Observable | Returns batch id, cost, processed kg, output kg, remaining capacity | `:1165-1188` |
| Settled | Transformation cost capitalised into the finished lot | `:1086-1105` |
| Repeatable | **No idempotency key** | `:887-1190` |

## Trace and notes

- The output id derives from a persisted sequence (`nextSequenceAfter('VAL-BATCH', ...)`, `:1055-1063`), so ids are unique.
- **F-01 (High):** the finished lot takes `profile.grade` (`:1120-1125`) rather than the source lot's persisted quality grade, so milk quality does not reach the cheese grade (the exception is flower lots).
- **F-02 (Medium):** there is no once key; replaying the same request processes the next batch of the lot and mints another lot. The dispatcher does not replay a call, but a retry after a timeout can.
- Cost affordability is checked before any mutation (`:1029-1031`), and a zero-value source is refused (`:1036-1038`).

Findings: F-01, F-02.
