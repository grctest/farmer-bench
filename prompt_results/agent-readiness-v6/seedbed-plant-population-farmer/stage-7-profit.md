# Stage 7: Profit

## Verdict

**Not verifiable.** Seed, machine time, establishment/replant and yield effects are source-verified; profitability requires a fixed-seed season that was not run.

## Public surface and trace

- **Public tool / action:** Aggregate reads
- **Exact schema / aliases:** Read-only.
- **Registration & availability predicate:** N/A
- **Handler:** computeNav.
- **Engine mutation:** None.
- **Scheduler / Night caller:** All listed passes.
- **Persisted state & invariants:** ledger, stands.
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
| Establishment affects yield and NAV | source-verified | crop-completion.ts:925; scoring.ts:1120 |
| No fixed-seed result | source-verified | no probe executed |

## Notes

No additional stage-specific notes.
