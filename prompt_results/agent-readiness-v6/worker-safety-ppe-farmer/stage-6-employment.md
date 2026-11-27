# Stage 6 — Employment (worker-safety and PPE farmer)

**Stage verdict: Fully functional (technical).** Filing ids/deadlines, lateness penalties, payroll timing, workers-comp premiums/claims and once-only postings are all live through registered tools and Night passes. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `file_labour_compliance` | filing id, kind | `complianceToolEntries` `src/farmbench/tools/registry/compliance.ts` | `fileLabourFiling` (`src/farmbench/engine/labour-compliance.ts:234`) validates id/deadline and posts fee | `advanceLabourComplianceNight` (:342) applies lateness/follow-up penalties once | status tool shows due filings | source-verified |
| `pay_payroll` | worker id / all | `laborPayrollToolEntries` `src/farmbench/tools/registry/labor-payroll.ts:19` | debits cash, credits wages, updates `payrollPaidDay` | Night payroll pass checks deadline and penalty | enabling tool on deadline | source-verified |
| `workersCompPremiumCents`, `workersCompClaimCents` | engine helpers | `src/farmbench/engine/labour-management.ts:792,804` | payroll-based premium and claim amount | consumed by payroll/Night | coverage status | source-verified |

## Complete trace

Filing and payroll handlers return typed domain rejections for unknown ids, late filing or insufficient cash, so a bad call never partially posts. Once-per-file markers prevent duplicate charges. Night passes are the authoritative source of lateness and claim penalties; `get_labour_compliance_status` reads the same persisted state, so observation and settlement agree. `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`) checks balanced cash/ledger rows at commit boundaries.

## Findings raised in this stage

- None.
