# Stage 2: Plan and fees

## Verdict

**Partially functional.** Filing handler and fee collection exist and are simulation-only; the status seam advertises unconfigured cadence while the Night sweep enforces it elsewhere. Caller-controlled fallback penalties are accepted.

## Public surface and trace

- **Public tool / action:** file_report report_type=mmp|mmp_initial|mmp_annual_update; record_construction_review; get_nmp_status (read, distinct path)
- **Exact schema / aliases:** file_report domain compliance, action file_report, phase M/A/E, report_type/reportType aliases; mmp aliases mmp/manure_management_plan; annual update only via mmp_annual_update.
- **Registration & availability predicate:** complianceToolEntries order 34 (tools/registry/compliance.ts:446); finance filings handler for construction review (tools/registry/finance-filings.ts:53).
- **Handler:** fileManureManagementPlan (tools/registry/compliance.ts:59) selected at :470-477; generic fallback penalty path at :537-541.
- **Engine mutation:** Persists plan initialFiledAt/anniversaryDayOfCropYear/filings (compliance.ts:190-231); initial fee = MMP_INITIAL_FILING_FEE_CENTS 25,000 plus construction permit quote (:128).
- **Scheduler / Night caller:** sweepMmpDeadlines (compliance.ts:557) via settlementSweepsNight (finance/lending-night.ts:124).
- **Persisted state & invariants:** extendedSystems.compliance.manureManagementPlan; programsState.applications for review keys.
- **Observation / alert:** get_mmp_status quotes initialFilingFeeQuoteCents/annualFeeDueCents; explicit strings externalSubmission not_performed, feeCollection implemented_provisional_simulation_only.
- **Ledger / NAV settlement:** postLedgerEntry (ledger.ts:141) for fees/penalties; cash reset from ledger.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Aliases present; split naming (mmp_annual_update not aliased from mmp+mode) (source-verified). |
| Reachable | Compliance domain always available; cash gate on fees (source-verified). |
| Executed | Handler routes to fileManureManagementPlan; no live probe (source-verified). |
| Effective | Fees posted to ledger; cadence enforcement actually in Night sweep, not status (source-verified). |
| Observable | annualUpdateEnforcement/constructionPermitEnforcement report unconfigured while sweep is live (source-verified). |
| Settled | Fees/penalties post once via ledger with marker keys (source-verified). |
| Repeatable | Annual due years repeat; no full-season probe (source-derived). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Initial filing fee $250; annual $15/AU clamped $15-$500 | source-verified | manure-management.ts:14-20, :219-232 |
| Construction review fee $250 at >=1000 AU; AA threshold 1000 | source-verified | manure-management.ts:65-78; compliance.ts:503 |
| 4-year P-Index/soil-test cadence, 1 sample/10 acres, 5-year retention | source-verified | manure-management.ts:73-76, :23 |
| Cadence helpers have no production caller | source-verified | src scan: only declarations in manure-management.ts |
| Generic filing penalty accepts caller daysLate/dailyPenaltyCents/capCents | source-verified | tools/registry/compliance.ts:537-541 |

## Notes

MMP path is explicitly simulation_recorded_unverified / not_performed externally; get_nmp_status is a separate voluntary synthetic-N plan with enforcement disabled.
