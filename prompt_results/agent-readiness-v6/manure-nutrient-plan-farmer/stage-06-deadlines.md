# Stage 6: Deadlines

Whether MMP anniversary deadlines post penalties once, notify the agent, and offer a recovery path, and whether a due date lands inside the 365-day horizon.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | `file_report report_type=mmp_annual_update`, `record_construction_review` (`tools/registry/finance-filings.ts:32`), `get_mmp_status`. |
| Reachable | Verified | Annual update requires a prior initial filing and a due year (`tools/registry/compliance.ts:117-129`). |
| Executed | Verified (symbol) | `sweepMmpDeadlines` runs from `settlementSweepsNight` (`engine/finance/lending-night.ts:139`). |
| Effective | Partial | Penalty is `min(45_000, round(fee * 0.1))` (`engine/compliance.ts:663-665`) and is stamped once per due year (`mmp_penalized:<year>`); a zero filing capacity silently skips it (MNP-01). |
| Observable | Verified | `NOTICE-MMP-LATE-<year>`, `NOTICE-CONSTRUCTION-REVIEW-*`; `manure:mmp_overdue` alert and `get_mmp_status` recovery pointer. |
| Settled | Verified | `fines` debit / `cash` credit; regulator reputation −2 (`compliance.ts:704-709`). |
| Repeatable | Verified | Penalty key prevents re-charge; grace `MMP_ANNUAL_UPDATE_GRACE_DAYS = 30`. |

## Trace

- Public tool/action: `file_report` (annual update), `record_construction_review`, `get_mmp_status`.
- Registration/availability: compliance domain, `M/A/E`.
- Handler: `sweepMmpDeadlines` (Night only), `fileManureManagementPlan`, `recordConstructionReview`.
- Engine mutation: `programsState.applications` markers, ledger, notices, reputation.
- Scheduler/Night caller: `settlementSweepsNight`.
- Persisted state/invariants: penalty markers, construction-review markers, filings.
- Observation/alert: late-update and construction-review notices; `manure:mmp_overdue`.
- Ledger/NAV: `fines`/`cash`, construction-review penalty 25,000c.
- Source symbol: `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`.
- Evidence class: source-verified.

## Verdict

Partially functional. The deadline and penalty machinery is live and idempotent, but its capacity source lets herd-driven operations escape both the late fee and construction review (MNP-01). A first-year filing made late in the crop year pushes the first anniversary past day 365, so no annual deadline necessarily fires in the audited horizon.
