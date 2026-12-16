# Stage 6 - Deadlines (Night sweep, penalties)

Verdict: **Partially functional** - the generic filing fallback prices a caller value. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `file_report`, `get_mmp_status`, `record_construction_review` are registered. |
| Reachable | pass | Deadlines apply once the plan is filed. |
| Executed | pass | `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` (line 628) runs inside `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` from `src/farmbench/engine/finance-system.ts#createFinanceSystem`; `advanceManureStorageNight` runs in the same Night order. |
| Effective | **partial** | The MMP path prices `min(MMP_LATE_PENALTY_CAP_CENTS, fee × MMP_LATE_PENALTY_PCT)` from the persisted plan fee with the 30-day grace. But the generic fallback in `src/farmbench/tools/registry/compliance.ts:631-646` computes `filingPenaltyCents(numberArg(input,'daysLate',0), ...)` while also listing `daysLate` in `ignoredArgs` - a caller value is priced and simultaneously reported as ignored. |
| Observable / recoverable | pass | Notices name the late plan and `get_mmp_status`/`file_report` are the recovery tools. |
| Settled / durable | pass | Penalty postings are once-guarded per year. |
| Repeatable / economical | pass | Annual cadence repeats. |

## Trace

- Tools: `file_report`, `get_mmp_status`.
- Engine: `sweepMmpDeadlines`, `MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS`, `recordConstructionReview`, `mmpCadenceWindow`.
- Night caller: `settlementSweepsNight` + `advanceManureStorageNight`.
- Persisted state: plan filings, penalty markers.
- Observation/alert: deadline notices.
- Ledger/NAV: `professional_fees` debit.
- Exact symbols as above.

## Notes

MF-03 in findings-and-fixes.md. The annual due date can fall near the horizon edge; the grace window is computed in absolute days and crosses the year boundary correctly.
