# Stage 6 — Employment

Goal: `file_labour_compliance`, `pay_payroll`, `get_labour_compliance_status`; verify
filing IDs/deadlines, lateness and follow-up penalties, payroll deadlines, workers-comp
premiums/claims, coverage and once-only postings.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `complianceToolEntries`, `laborPayrollToolEntries` |
| Reachable | Pass | filing id must be published |
| Executed | Pass (source) | `fileLabourFiling` posts the late penalty (`src/farmbench/engine/labour-compliance.ts:252-357`) |
| Effective | Partial | Night enforcement early-returns when the seam is absent (WSP-01) |
| Observable | Pass | `labourComplianceObservation` reports status and deadlines |
| Settled/durable | Pass (source) | `fines`/`cash` postings; `ALREADY_FILED` per year (`:278-285`) |
| Repeatable | Pass | one filing per id per year; obligations keyed per year |

## Trace

- **Requirements:** minimum-wage report day 60 (1,500/day, cap 45,000), guest-worker plan
  day 120 (2,000/day, cap 50,000), pesticide applicator record day 90 (2,000/day, cap
  60,000) (`labour-compliance.ts:51-73`).
- **Handler:** `file_labour_compliance`, `buy_ppe`, `pay_payroll`.
- **Engine mutation:** filing records, obligations, ledger.
- **Scheduler/Night caller:** `advanceLabourComplianceNight` (`labour-compliance.ts:360`),
  called from the Night finance pass; workers-comp premium/claim in
  `labour-management.ts`.
- **Persisted state/invariants:** at most 30 filings, 12 PPE lines;
  `state/invariants-extra.ts:364`.
- **Observation/alert:** overdue notice with `enablingTool: file_labour_compliance`.
- **Ledger/NAV:** `fines` debit / `cash` credit.
- **Source symbols:** `fileLabourFiling`, `advanceLabourComplianceNight`,
  `workersCompPremiumCents`, `workersCompClaimCents`.
- **Evidence class:** source-verified.

## Defect

`advanceLabourComplianceNight` returns immediately when
`state.extendedSystems?.labourCompliance` is undefined, and no opening scenario creates it.
A farm that never files or buys PPE therefore never accrues the unfiled-filing penalties
(WSP-01).

Verdict: **partially functional**. Runtime: not re-probed.
