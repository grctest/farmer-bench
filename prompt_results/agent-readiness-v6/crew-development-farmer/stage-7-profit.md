# Stage 7: Profit

## Verdict

**Not verifiable.** Costs and quality effects are source-verified; persona profitability requires a fixed-seed season run that was not performed.

## Public surface and trace

- **Public tool / action:** Aggregate reads
- **Exact schema / aliases:** Read-only.
- **Registration & availability predicate:** N/A
- **Handler:** computeNav (scoring.ts:757).
- **Engine mutation:** None.
- **Scheduler / Night caller:** All listed Night jobs.
- **Persisted state & invariants:** ledger, worker seams.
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
| Wages/training/withholding affect ledger | source-verified | labor-system.ts payroll paths |
| No fixed-seed result | source-verified | no probe executed |

## Notes

No additional stage-specific notes.
