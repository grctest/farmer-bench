# Stage 7: Profit

## Verdict

**Not verifiable.** Indemnity, prevention cost and blocked-sale effects are source-verified but no season run establishes persona profitability.

## Public surface and trace

- **Public tool / action:** Aggregate of prior stages
- **Exact schema / aliases:** Read-only aggregation.
- **Registration & availability predicate:** N/A
- **Handler:** computeNav (scoring.ts:757).
- **Engine mutation:** None.
- **Scheduler / Night caller:** All listed Night passes.
- **Persisted state & invariants:** ledger, herd state, receivables.
- **Observation / alert:** computeNav, herd status.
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
| Indemnity and mortality affect ledger/NAV | source-verified | livestock-reportable.ts:377; scoring.ts:757 |
| No fixed-seed profit result available | source-verified | no probe executed |

## Notes

No additional stage-specific notes.
