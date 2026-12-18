# Stage 2 — Eligibility (emergency microloan)

Verdict: **Fully functional**. Evidence class: **source-verified** (no runtime probe).

## Evidence matrix

| Gate / claim | Source evidence | Result |
|---|---|---|
| Distress is a state-derived gate | `src/farmbench/engine/credit.ts#emergencyMicroDistressReason:268-286` reads `cashCents`, `negativeCashDays`, `defaultedLoanId`, `mandatoryPaymentFailure`, `insolventDays`, `debtCents` vs `operatingLineCents` | Pass |
| Solvent farm cannot draw | Handler `tools/registry/finance.ts:584-596`: `distressReason === null` → `code: 'NOT_ELIGIBLE'`, `reason: 'NO_DISTRESS'`, `enablingTool: 'get_insolvency_status'` | Pass (EM-01 resolved) |
| Ineligible request posts nothing | The `NOT_ELIGIBLE` branch returns the input `state`; dispatcher commits an identical state | Pass |
| No caller-forged cash / rate | Handler arguments are `amount`/`amountCents` only; distress and cap come from state/constants; `creditRatePct` emergency branch (`credit.ts:365-367`) is not a caller input | Pass |
| Second concurrent draw refused | Handler `finance.ts:567-583` returns `PRECONDITION_FAILED` / `OPEN_EMERGENCY_LOAN` with `enablingTool: 'repay_term_loan'`; engine `finance.ts#requestEmergencyMicro:757-763` throws `LIMIT_REACHED` as a backstop | Pass |
| Eligible request reaches engine only after gates | `finance.ts:597-598` calls `requestEmergencyMicro` after all guards | Pass |
| Negative default outcome is non-crashing in source | All refusal branches return a result object; no `throw` on the eligibility path (engine throws are caught at `finance.ts:623-629`) | Pass |

## Complete trace

| Stage element | Symbol / file | Effect | Class |
|---|---|---|---|
| Public tool | `request_emergency_micro` (`tools/registry/finance.ts:530`, phase `M/A/E`) | Sole draw opener | source-verified |
| Handler | `finance.ts:536-596` | Validates amount, caps, blocks open loans, applies distress gate | source-verified |
| Engine mutation | None on the ineligible path; on eligible path `finance.ts#requestEmergencyMicro:741` | No posting when refused | source-verified |
| Night caller | `finance/lending-night.ts#interestAccrualNight:88` (does not create eligibility) | — | source-verified |
| Observation | `credit.ts#emergencyMicroCreditObservation:211-218` returns `undefined` when neither distress nor micro debt is present; `get_insolvency_status` publishes the bankruptcy reason | Solvent farm stays neutral | source-verified |
| Ledger effect | None on refusal | No cash/debt movement | source-verified |
| Exact source symbol | `credit.ts#emergencyMicroDistressReason`, `#openEmergencyMicroLoan`; `finance.ts#request_emergency_micro` handler (`NOT_ELIGIBLE` / `PRECONDITION_FAILED`) | — | source-verified |

## Notes / caveats

- The distress gate includes `AT_CREDIT_LIMIT` (`credit.ts:278-284`), so a farm at its
  operating line with little cash is eligible even before cash goes negative. That is a
  published last-resort rule, not an open finding.
- `emergencyMicroDistressReason` is also reused by the observation (`credit.ts:214`),
  so the gate and the agent's view share one authority.

## Resolved since prior audit

- EM-01 (prompt notes): the draw handler calls the distress predicate and returns
  `NOT_ELIGIBLE` with `enablingTool: 'get_insolvency_status'` for a solvent farm.
  Current source: `tools/registry/finance.ts:584-596`. Cross-checked and not
  re-reported as open.
