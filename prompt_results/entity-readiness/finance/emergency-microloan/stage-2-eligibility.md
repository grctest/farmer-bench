# Stage 2 — Eligibility

**Stage verdict: not functional.** The distress predicate is applied with inverted polarity.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | Same tool `request_emergency_micro` (`registry/finance.ts:471`). |
| Reachable | Intended: only a distressed farm. Actual: any farm for which `emergencyMicroDistressReason` returns `null` (i.e. healthy). |
| Executed | `const distressReason = emergencyMicroDistressReason(state); if (distressReason !== null) return NOT_ELIGIBLE` (`registry/finance.ts:508-519`). |
| Effective | `emergencyMicroDistressReason` returns a non-null reason **when distressed** (`NEGATIVE_CASH`, `LOAN_DEFAULT`, `MANDATORY_PAYMENT_FAILURE`, `INSOLVENT`, `AT_CREDIT_LIMIT`) and `null` when healthy (`credit.ts:142-160`). The handler rejects the non-null case, so distress is refused and solvency is accepted. |
| Observable | Rejection says `NOT_ELIGIBLE` with `reason` and `enablingTool:'get_insolvency_status'` (`finance.ts:510-518`) — but only for distressed farms. |
| Settled | Rejection posts nothing; accepted draw posts cash + debt. |
| Repeatable | Deterministic inversion. |

## Trace

- Public tool: `request_emergency_micro`.
- Availability predicate: none beyond phase.
- Handler guard: `registry/finance.ts:508-519`.
- Engine authority: `credit.ts#emergencyMicroDistressReason` (`credit.ts:142-160`).
- Persisted state: reads `finance.cashCents`, `negativeCashDays`, `defaultedLoanId`, `mandatoryPaymentFailure`, `insolventDays`, `debtCents`, `operatingLineCents`.
- Ledger/NAV: no posting on rejection.

## Assessment

The prompt's implementation note claims EM-01 is resolved with `NOT_ELIGIBLE` "for a solvent farm"; current source does the opposite. A solvent farm draws, and a farm with negative cash is refused. This is finding EM-01 (Critical).
