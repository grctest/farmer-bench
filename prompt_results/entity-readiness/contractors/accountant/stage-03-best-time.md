# Stage 3 - Best time to engage

Verdict: **Fully functional** for timing mechanics; freshness is *not* enforced downstream (ACT-02).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Five-day lag visible before committing | `SPECIALISTS.accountant.lagDays = 5` published in status | source-verified: `src/farmbench/engine/consultation.ts:61-68`; `src/farmbench/tools/registry/consultation.ts:188-215` |
| Lender review window | day 1-30, or day >= 275 (`OPERATING_LINE_DUE_DAY`) | source-verified: `src/farmbench/engine/lender.ts:38-44,120-128` |
| Filing window | day 300 onward | source-verified: `src/farmbench/engine/tax.ts:639`; `src/farmbench/tools/registry/finance-tax.ts:167-176` |
| Request must precede the window by the lag | a request on day D replies at Night of D+5; to be ready by day 30 the request must be on or before day 25 | source-verified: `consultation.ts:415-418,527-545`; arithmetic |
| Package gate reads the projection inside the window | `file_lender_package` checks `lenderReviewWindowOpen(state.clock.day)` when recomputing terms | source-verified: `src/farmbench/tools/registry/finance-credit.ts:690-700` |
| Freshness enforced | **no**: `resolveProjectionArtifact` and `lenderFiledDocuments` do not check the 90-day expiry, and the projection key is yearless (ACT-02) | source-verified: `consultation.ts:1594-1616`; `lender.ts:596-635` |
| Best practice (settled books) supported | the projection is derived from the ledger/cash-flow report at reply time | source-verified: `consultation.ts:570-598`; `src/farmbench/engine/financial-report.ts` |

## Notes

- One consult cannot serve both ends of the year cleanly: a day-25 projection is stale by the day-300 filing window (90-day freshness), while a day-275+ projection misses the early review window. Because freshness is not enforced, the early projection can still be filed late - which is the ACT-02 exposure rather than a timing fix.
