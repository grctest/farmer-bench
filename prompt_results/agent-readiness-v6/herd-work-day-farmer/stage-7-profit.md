# Stage 7: Profit

## Verdict

**Not verifiable.** Session, drench, treatment, power and follow-up effects are source-verified; no season run establishes persona profitability.

## Public surface and trace

- **Public tool / action:** Aggregate reads
- **Exact schema / aliases:** Read-only.
- **Registration & availability predicate:** N/A
- **Handler:** computeNav (scoring.ts:757).
- **Engine mutation:** None.
- **Scheduler / Night caller:** All listed passes.
- **Persisted state & invariants:** ledger, herd state.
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
| Session cost and treatment effects persist | source-verified | herd-work.ts:177-205, :367-375 |
| No fixed-seed result | source-verified | no probe executed |

## Notes

No additional stage-specific notes.
