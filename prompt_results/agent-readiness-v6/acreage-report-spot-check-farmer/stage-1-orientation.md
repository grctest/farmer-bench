# Stage 1 — Orientation

**Verdict: partially functional.** Base acres, planted history, filed acres, spot-check preview and deadlines are readable, but the published deadline contradicts the live gate.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_fsa_payment`, `get_field_status`, `get_observation`, `get_upcoming_obligations` | source-verified |
| Reachable | pass | read-only | source-verified |
| Executed | pass | `fsaPaymentReadout` (`fsa.ts:69`) returns payment, eligibility and `acreageSpotCheck` | source-verified |
| Effective | partial | readout publishes `deadlineDay: FSA_ENROLMENT_DEADLINE_DAY` (30) and `paymentLagDays: 215-30`, while the election gate accepts day 259-345 (AR-1) | source-verified |
| Observable | pass | deadline and spot-check alerts name `file_acreage_report`/`apply_grant` | source-verified |
| Settled | n/a | read-only | source-verified |

## Trace

- Tools: `get_fsa_payment` (`registry/finance.ts`), `get_field_status`, `get_observation`, `get_upcoming_obligations`.
- Engine read: `fsaPaymentReadout` (`fsa.ts:69`), `FSA_ENROLMENT_DEADLINE_DAY`/`FSA_ACREAGE_REPORT_DEADLINE_DAY`/`FSA_PAYMENT_DAY` (`programs.ts:123-127`), `fsaElectionDayFor` (146), `programsState.applications`.
- Persisted state: base acres, applications keys, funds.
- Observation: `observe-alerts.ts` program deadlines with enabling tools.
- Ledger/NAV: receivables read through `fsaReceivableValuation`.

## Notes

Leased ground is represented through the field list and the lease/program applications; `file_acreage_report` is explicitly reachable from a lease-only farm. The deadline readout is the weak point (AR-1).
