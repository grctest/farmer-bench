# Stage 3 — Follow-ups

**Verdict: partially functional.** The bounded follow-up exists and is once-per-year, but two Night authorities can price the same miss and the never-filed path is frozen.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | no extra tool; driven by `advanceLabourComplianceNight` and `payrollPenaltyNight` | source-verified |
| Reachable | pass | runs every Night when `labourCompliance` exists | source-verified |
| Executed | pass | late record → follow-up remainder charged; `penalizedYears` appended (`labour-compliance.ts:387-411`) | source-verified |
| Effective | partial | unfiled obligation charged once then gated by `labour_filing_unfiled:<year>:<id>` marker (`labour-compliance.ts:422-432`) | source-verified |
| Observable | pass | `LABOUR_FILING_OVERDUE` and `LABOUR_FILING_UNFILED` notices with enabling tools | source-verified |
| Settled/durable | partial | `penalizedYears` and markers persist; a never-filed year cannot accrue past the first charge | source-verified |

## Trace

- Engine mutation: `fines` debit / `cash` credit; `obligations[]` records `chargedCents`; markers pushed into `programsState.applications`.
- Night caller: `labor-system.ts:556` (`runNightDomainPasses`); payroll counterpart in `finance/payroll-night.ts:19`.
- Persisted state/invariants: `penalizedYears` prevents a duplicate follow-up per year; the obligation marker is shared with payroll night.
- Ledger/NAV: cash reset from ledger in `advanceLabourComplianceNight` (475-478).
- Symbols: `labourFollowUpPenaltyCents` (41), `LABOUR_FOLLOW_UP_DAYS` (39).

## Notes

LC-1: On the first Night after a due day the obligation is charged at `daily × lateDays` (1 late day) and the marker is written. Later Nights skip it. `payrollPenaltyNight` also tests the same marker and would charge `labourFollowUpPenaltyCents` (2 × daily) but is skipped once the marker exists, so the ordering decides the amount. Never filing therefore costs one day of penalty for the year; filing later charges the remaining capped amount. The comment "assessed once for the year" documents the behavior, but it contradicts the published cap and the payroll daily accrual.
