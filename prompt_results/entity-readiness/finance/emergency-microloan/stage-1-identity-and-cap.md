# Stage 1 — Identity and cap

**Stage verdict: fully functional.**

The draw is capped at the published $5,000 limit and gets a unique id under `EMERG-MICRO-` from a persisted monotonic sequence.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `request_emergency_micro` at `src/farmbench/tools/registry/finance.ts:471` (order 21.5), provider-visible. `amountCents` is a common schema key (`input-schema-fallbacks.ts:863`). |
| Reachable | Phase `M/A/E`; requires positive integer amount. |
| Executed | Handler `finance.ts:477-557` → `requestEmergencyMicro` (`engine/finance.ts:676-723`). |
| Effective | `emergencyMicroLoanDrawCents` = `min(requested, EMERGENCY_MICRO_LOAN_CAP_CENTS)` (`credit.ts:375-380`); cap `500_000` (`credit.ts:94`). Id `${EMERGENCY_MICRO_LOAN_PREFIX}${year}-${day}-${sequence}` (`finance.ts:700`), prefix `EMERG-MICRO-` (`credit.ts:129`). |
| Observable | Response reports `requestedCents`, `drawnCents`, `cappedCents`, `capCents`, `loanId`, `dueDay` (`finance.ts:525-548`). |
| Settled | `issueTermLoan` posts cash debit / term-loan credit once (`finance.ts:708-715`, `412-474`). |
| Repeatable | Sequence persists in `programsState.funds.emergency_micro_seq`, so ids are not reused after repayment (`finance.ts:692-706`). |

## Trace

- Public tool: `request_emergency_micro`.
- Handler: validates amount (`finance.ts:484-490`), caps (`:491-507`), then (inverted) distress check (`:508-519`), then draw (`:521`).
- Engine mutation: one term loan plus one balanced ledger posting (`finance.ts:676-723`).
- Night caller: `accrueEmergencyMicroInterest` and `serviceDueTermLoans` in `lending-night.ts:101-102`.
- Persisted state: `finance.termLoans` entry with `microInterestChargedThroughDay`, `dueYearIndex`, `dueDay` (`finance.ts:708-715`); funds sequence.
- Observation/alert: response fields; `get_lender_status` termLoans list (`registry/finance.ts:1465-1471`).
- Ledger/NAV: cash + liability; NAV debt bucket reads term loans.

## Assessment

Cap and id authority are single-sourced and caller-independent. EM-04 ("same-day id reuse") does not reproduce: the persisted sequence increments on every draw (`finance.ts:693-700`). No defect found at this stage.
