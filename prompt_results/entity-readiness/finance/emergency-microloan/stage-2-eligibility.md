# Stage 2 — Eligibility

## Scope

A solvent farm with no distress cannot draw; an ineligible request returns a specific code and posts nothing.

## End-to-end trace

| Element | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Public tool | `request_emergency_micro` | `src/farmbench/tools/registry/finance.ts` line 590 | source-verified |
| Handler | Pre-checks an open micro-loan (`PRECONDITION_FAILED` / `OPEN_EMERGENCY_LOAN`, `enablingTool: 'repay_term_loan'`), then calls `emergencyMicroDistressReason(state)`. A null reason returns `NOT_ELIGIBLE` with `reason: 'NO_DISTRESS'` and `enablingTool: 'get_insolvency_status'` and returns the *same* `state` (no mutation, no ledger entry) | `src/farmbench/tools/registry/finance.ts` lines 626–657 | source-verified |
| Distress gate | `emergencyMicroDistressReason` returns the first applicable reason: `NEGATIVE_CASH` when `cashCents < 0` or `negativeCashDays > 0`; `LOAN_DEFAULT` when `defaultedLoanId` is set; `MANDATORY_PAYMENT_FAILURE`; `INSOLVENT` when `insolventDays > 0`; `AT_CREDIT_LIMIT` when `debtCents >= operatingLineCents` and cash is under 10% of the line; otherwise `null` | `src/farmbench/engine/credit.ts#emergencyMicroDistressReason` line 285 | source-verified |
| Engine mutation | `requestEmergencyMicro` re-clamps and issues the loan. It does **not** call the distress predicate itself; the gate lives at the registry handler | `src/farmbench/engine/finance.ts#requestEmergencyMicro` line 788 | source-verified |
| Night caller | Not an eligibility path. The Night lending pass does call `serviceDueTermLoans` and `accrueEmergencyMicroInterest` from `interestAccrualNight` | `src/farmbench/engine/finance/lending-night.ts` lines 111–112; `src/farmbench/engine/finance-system.ts` line 180 | source-verified |
| Observation | `emergencyMicroCreditObservation` returns `undefined` when `distressReason === null` and there are no micro loans; otherwise it publishes `distressReason`, `negativeCashDays`, `distressFeeThresholdDays`, `distressFeeCents`, `distressFeePosted` | `src/farmbench/engine/credit.ts#emergencyMicroCreditObservation` line 218 | source-verified |
| Ledger effect | An ineligible draw returns `state` unchanged, so nothing is posted and no loan is created. A successful draw posts one cash debit / `term_loan` credit | `src/farmbench/tools/registry/finance.ts` lines 644–657; `src/farmbench/engine/finance.ts#issueTermLoan` line 483 | source-verified |
| Supporting read | `get_insolvency_status` is a read-only solvency view and is phase `*`; it publishes `insolvent` and `reason` (including `loan_default`) | `src/farmbench/tools/registry/finance.ts` line 1862 | source-verified |

### Gate behavior

- A solvent farm with healthy cash, no arrears, no default and both counters at zero receives `NOT_ELIGIBLE` / `NO_DISTRESS` from the public handler. The handler returns the input `state` object, so the dispatcher sees no state change and nothing posts.
- An ineligible request (or an open loan) is not routed into `requestEmergencyMicro`, so the engine cannot post a draw through this path.
- `emergencyMicroDistressReason` reads derived finance state (`cashCents`, `negativeCashDays`, `defaultedLoanId`, `mandatoryPaymentFailure`, `insolventDays`, `debtCents` vs `operatingLineCents`), not caller-supplied arguments.

### Note on engine-level enforcement

The engine export `requestEmergencyMicro` is intentionally not distress-gated: the committed unit test calls it directly on a fresh state and expects issuance (`tests/unit/engine/emergency-micro-loan.test.ts`). For an agent, the public `request_emergency_micro` path is the only production caller and it applies the gate first. This is a defense-in-depth observation, not a separate finding.

### Potential mismatch on discovery

With no loan and no distress, the observation slice is omitted. The agent can only learn the terms from the tool description or from `get_credit_status` (which currently does not publish micro terms). This is recorded as low finding EM-10 in [findings-and-fixes.md](findings-and-fixes.md).

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass (source-verified) | One tool path; `get_insolvency_status` is the disclosed enabling read |
| Reachable | Pass at the public tool (source-verified) | Distress predicate is evaluated before the engine call |
| Executed | Pass at the public tool (source-verified) | `NOT_ELIGIBLE` path returns unchanged state and posts nothing |
| Effective | Pass at the public tool (source-verified) | The engine is only invoked after a non-null reason |
| Observable / recoverable | Partial | Terms are visible only when distressed or carrying a loan (EM-10) |
| Settled / durable | Not applicable to this stage | No state change on rejection |
| Repeatable / economical | Pass (source-verified) | Rejected requests cannot mint cash or loans |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Solvent farms get `NOT_ELIGIBLE` / `NO_DISTRESS` | source-verified | `src/farmbench/tools/registry/finance.ts:644-657` |
| The five distress reasons are derived from state | source-verified | `src/farmbench/engine/credit.ts:285-303` |
| Rejection returns unmodified state | source-verified | `src/farmbench/tools/registry/finance.ts:646-656` |
| Engine-level draw is ungated (test relies on it) | committed-artifact | `tests/unit/engine/emergency-micro-loan.test.ts:56` |
| Observation withholds terms on a healthy farm | source-verified | `src/farmbench/engine/credit.ts:220-226` |

## Stage verdict

**Source-verified pass at the public tool gate.** Eligibility is derived from persisted state and an ineligible request is non-mutating. The engine export remains intentionally ungated for direct callers; that is recorded as an observation rather than a defect. Runtime not re-probed.

