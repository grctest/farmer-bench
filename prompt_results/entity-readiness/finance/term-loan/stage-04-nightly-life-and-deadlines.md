# Stage 4 — Nightly life and deadlines

**Entity:** `term loan` · **Verdict: Functional (TL-04 resolved)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Scheduler / Night caller | `finance/lending-night.ts#interestAccrualNight:64-102`, `runTick` | source-verified |
| Engine mutation | `accrueTermLoanInterest`, `serviceDueTermLoans` (`:86,88`) | source-verified |
| Disbursement settlement | `settleDueCreditDisbursements` (`:89`) | source-verified |
| Horizon guard | `finance-credit.ts:308-325` | source-verified |
| Persisted state / invariants | `finance.termLoans`, ledger pairs | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Nightly term accrual and service | `lending-night.ts:86,88` | source-verified | Executed | PASS |
| Due-loan servicing posts once | `serviceDueTermLoans` | source-verified | Settled | PASS |
| No post-horizon disbursement | `finance-credit.ts:308-325` | source-verified | Effective | PASS (TL-04 resolved) |

**Gates:** all PASS.

**Findings:** None open. TL-04 (was Medium) **resolved**.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. TL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard. Post-remediation context: TL-02 — `credit.ts#lenderStandingTermFactor` is applied at `finance.ts#issueTermLoan` and `finance/lending-night.ts#interestAccrualNight`. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance.ts#issueTermLoan`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/credit.ts#creditDecision`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
