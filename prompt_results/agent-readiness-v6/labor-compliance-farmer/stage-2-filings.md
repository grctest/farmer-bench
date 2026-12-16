# Stage 2 — Filings

**Verdict: partially functional.** Filing works, is annually unique and non-destructive, but lateness pricing is split across filing time and Night.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `file_labour_compliance` (compliance domain, M/A/E) accepts `filingId`/`filing_id`; `LABOUR_FILING_IDS` = minimum_wage_report, guest_worker_plan, pesticide_applicator_filing | source-verified |
| Reachable | pass | no prerequisite; unknown id rejected with `VALIDATION_ERROR` | source-verified |
| Executed | pass | `fileLabourFiling` (`labour-compliance.ts:268`) validates, prices, posts and appends a record | source-verified |
| Effective | partial | late penalty = `min(cap, (day-due)*daily)` minus prior obligation charge; follow-up only previewed | source-verified |
| Observable | pass | result returns `penaltyCents`, `followUpCents`, `annualLiabilityCents`; rejection keeps state | source-verified |
| Settled/durable | pass | `fines` debit / `cash` credit; `cashCents` reset from `accountBalanceCents(ledger,'cash')` | source-verified |

## Trace

- Tool/action/schema: `file_labour_compliance` (`compliance.ts:921`); args `filingId|filing_id`; no caller date or amount.
- Registration/availability: one entry, provider-visible, phases M/A/E.
- Handler: `fileLabourFiling`.
- Engine mutation: appends `LabourFilingRecord` (`id: LABOURFILING-<year>-<filingId>`, `lateDays`, `penaltyCents`, `penalizedYears`).
- Scheduler/Night caller: `advanceLabourComplianceNight` via `runNightDomainPasses` (`labor-system.ts:556`).
- Persisted state/invariants: one filing per `(filingId, yearIndex)`; `MAX_LABOUR_FILINGS` = 30; `RECORD_CAP_EXCEEDED` and `ALREADY_FILED` are non-destructive.
- Observation/alert: filing record + annual liability preview.
- Ledger/NAV: `fines` expense, cash credit; no double posting at filing.
- Symbols: `LABOUR_FILING_REQUIREMENTS` (52), `compliancePenaltyCents` (`compliance-system.ts:5`).

## Notes

The due-day check uses `clock.day - requirement.dueDay`, so filing on the due day is on time and day+1 is one late day. Deadline is per crop year; a second year can file again.
