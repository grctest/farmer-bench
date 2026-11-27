# Stage 7: Profit

## Verdict

**Not verifiable.** Costs and fees are source-verified but persona profitability cannot be established without a fixed-seed season run, which was not authorized.

## Public surface and trace

- **Public tool / action:** Aggregate reads: get_mmp_status, get_field_status, get_nutrient_status, NAV via scoring
- **Exact schema / aliases:** Read-only aggregation of the prior six stages.
- **Registration & availability predicate:** All tools already covered.
- **Handler:** computeNav (scoring.ts:757).
- **Engine mutation:** No direct mutation at this stage.
- **Scheduler / Night caller:** All Night passes listed above.
- **Persisted state & invariants:** ledger, receivables, inventory, field state.
- **Observation / alert:** computeNav and field status.
- **Ledger / NAV settlement:** postLedgerEntry once per event; computeNav includes fields/crops/inventory.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | N/A (aggregation). |
| Reachable | N/A. |
| Executed | N/A. |
| Effective | Costs persist to ledger (source-verified). |
| Observable | NAV visible (source-verified). |
| Settled | Ledger-based (source-verified). |
| Repeatable | Not probed; no profitability claim. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Filing/permit fees, registration and overflow fines modeled | source-verified | manure-management.ts:14-20; manure-storage.ts:265-287, :78-82 |
| Scoring reads MMP filings and crop stands | source-verified | scoring-nav-helpers.ts:83; scoring.ts:1120 |
| No manure profitability band published; no fixed-seed run | source-verified | absence of band in docs; no probe executed |

## Notes

Report technical support and economic viability separately; do not infer profitability from seed 1 or the generic reference year.
