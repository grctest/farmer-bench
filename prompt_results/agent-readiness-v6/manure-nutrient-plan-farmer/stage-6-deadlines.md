# Stage 6: Deadlines

## Verdict

**Partially functional.** Night sweep posts late penalties/reputation and construction-review check is live; status advertises unconfigured cadence and a parallel cadence view exists.

## Public surface and trace

- **Public tool / action:** sweepMmpDeadlines via settlementSweepsNight; recordConstructionReview; get_mmp_status recovery
- **Exact schema / aliases:** file_report report_type=mmp_annual_update for recovery; construction review via filings handler.
- **Registration & availability predicate:** finance filings registry (tools/registry/finance-filings.ts:4, :53); get_mmp_status phase *.
- **Handler:** sweepMmpDeadlines (compliance.ts:557); recordConstructionReview (:539).
- **Engine mutation:** Posts MMP_ANNUAL_UPDATE_LATE notice, fines debit/cash credit, reputation -2; construction review overdue once-only via CONSTRUCTION_REVIEW_PENALIZED_KEY.
- **Scheduler / Night caller:** settlementSweepsNight (finance/lending-night.ts:105, :124) called in createFinanceSystem (:143).
- **Persisted state & invariants:** programsState.applications marker keys; ledger; notices.
- **Observation / alert:** get_mmp_status annualFeeDueCents; mmpCadenceView overduePenaltyCents (manure-storage.ts:1105); notices.
- **Ledger / NAV settlement:** postLedgerEntry (ledger.ts:141) with fines/cash lines; cash recomputed from ledger.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | No dedicated deadline tool; recovery via existing file_report (source-verified). |
| Reachable | Requires filed plan with anniversaryDay (source-verified). |
| Executed | Night sweep live (source-verified). |
| Effective | Penalty + notice + reputation posted once (source-verified). |
| Observable | Status under-reports enforcement as unconfigured (source-verified). |
| Settled | Marker keys guard repeats (source-verified). |
| Repeatable | Annual due years can exceed one season; source-derived only. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Late penalty 10% of fee, capped 45,000 cents; 30-day grace | source-verified | compliance.ts:494-500 |
| Construction review at >=1000 AU; 25,000-cent one-time penalty | source-verified | compliance.ts:503-506, :650-680 |
| Sweep is a live Night caller | source-verified | finance/lending-night.ts:124; finance-system.ts:143 |
| Parallel cadence view computes overdue penalty but status says unconfigured | source-verified | manure-storage.ts:1025-1105 vs manure-management.ts:201 |

## Notes

Annual due date can fall outside the 365-day horizon; no probe of a full season.
