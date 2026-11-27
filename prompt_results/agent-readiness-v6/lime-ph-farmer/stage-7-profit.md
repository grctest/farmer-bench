# Stage 7: Profit

## Verdict

**Not verifiable.** A three-season lime staleness window exceeds the 365-day horizon; no fixed-seed profitability result was probed.

## Public surface and trace

- **Public tool / action:** Aggregate reads
- **Exact schema / aliases:** Read-only.
- **Registration & availability predicate:** N/A
- **Handler:** computeNav.
- **Engine mutation:** None.
- **Scheduler / Night caller:** All listed passes.
- **Persisted state & invariants:** ledger, soil.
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
| Repeatable | Staleness cycle not coverable in one horizon; no probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| LIME_STALE_SEASONS=3 => 1095 days > 365 horizon | source-verified | soil-grading.ts:301-303 |
| Corrected pH yield effect modeled | source-verified | soil.ts:690; agronomy.ts:1510 |
| No fixed-seed result | source-verified | no probe executed |

## Notes

No additional stage-specific notes.
