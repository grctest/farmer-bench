# Stage 5: Compaction pricing

## Verdict

**Partially functional.** compactionUplift is a persisted state increment from implement weight/tyre pressure/wetness; any cost comes from fuel/wear settlement, not from a compaction price.

## Public surface and trace

- **Public tool / action:** Reads of compaction via get_field_status; planting/tillage work-order inputs
- **Exact schema / aliases:** implementWeightKg/tyrePressureKpa/traffic lane accepted on planting and operation effects.
- **Registration & availability predicate:** field-work, scheduler.
- **Handler:** compactionUplift (soil-grading.ts:93).
- **Engine mutation:** Uplift at crop-completion.ts:1086 and crop-operations.ts:1340.
- **Scheduler / Night caller:** Completion at scheduler tick.
- **Persisted state & invariants:** field.compaction.
- **Observation / alert:** Compaction in field status.
- **Ledger / NAV settlement:** Yield drag via compactionYieldFactor (:125).

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Inputs on existing tools (source-verified). |
| Reachable | Caller-supplied settings (source-verified). |
| Executed | Completion path live (source-verified). |
| Effective | Compaction and yield factor change (source-verified). |
| Observable | Field status (source-verified). |
| Settled | Yield at harvest (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| compactionUplift increments persisted compaction | source-verified | soil-grading.ts:93; crop-completion.ts:1086 |
| compactionYieldFactor feeds quality | source-verified | soil-grading.ts:125, :458 |
| No monetary compaction price | source-verified | no cost symbol in compaction helpers |

## Notes

No additional stage-specific notes.
