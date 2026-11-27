# Stage 7: Profit

## Verdict

**Not verifiable.** Waiting, drainage, tillage, wear and compaction effects are source-verified; persona profitability requires a fixed-seed season that was not run.

## Public surface and trace

- **Public tool / action:** Aggregate reads
- **Exact schema / aliases:** Read-only.
- **Registration & availability predicate:** N/A
- **Handler:** computeNav.
- **Engine mutation:** None.
- **Scheduler / Night caller:** All listed passes.
- **Persisted state & invariants:** ledger, fields.
- **Observation / alert:** computeNav.
- **Ledger / NAV settlement:** postLedgerEntry.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | N/A. |
| Reachable | N/A. |
| Executed | N/A. |
| Effective | Source-verified. |
| Observable | Source-verified. |
| Settled | Source-verified. |
| Repeatable | Not probed. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Drainage/tillage costs persist | source-verified | tile-drainage.ts:154; crop-operations.ts:1203 |
| No fixed-seed result | source-verified | no probe executed |

## Notes

No additional stage-specific notes.
