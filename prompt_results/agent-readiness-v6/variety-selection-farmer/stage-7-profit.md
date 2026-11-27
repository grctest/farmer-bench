# Stage 7: Profit

## Verdict

**Not verifiable.** Seed premium, establishment and grade effects are source-verified; persona profitability cannot be inferred without a fixed-seed season.

## Public surface and trace

- **Public tool / action:** Aggregate reads
- **Exact schema / aliases:** Read-only.
- **Registration & availability predicate:** N/A
- **Handler:** computeNav (scoring.ts:757).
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
| Variety traits affect yield/grade | source-verified | crop-completion.ts:776-782 |
| No fixed-seed result | source-verified | no probe executed |

## Notes

No additional stage-specific notes.
