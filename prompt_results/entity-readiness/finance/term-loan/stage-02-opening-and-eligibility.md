# Stage 2 — Opening and eligibility

**Entity:** `term loan` · **Verdict: Partial (TL-04 resolved; TL-06 open)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `request_credit`, `refinance_loan` (`tools/registry/finance.ts:451`) | source-verified |
| Handler | eligibility screen + `creditDecision` (`finance-credit.ts`, `credit.ts:215-273`) | source-verified |
| Engine mutation | `finance.ts#issueTermLoan` balanced posting; refinance direct mutation (`:478-511`) | source-verified |
| Scheduler / Night caller | `settleDueCreditDisbursements` (`lending-night.ts:89`) | source-verified |
| Persisted state / invariants | `finance.termLoans`; monotonic credit sequence (`finance-credit.ts:348-357`) | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Eligibility/collateral gate before cash | `finance.ts#issueTermLoan` | source-verified | Executed | PASS |
| Disbursement cannot land beyond day 365 | `finance-credit.ts:308-325` | source-verified | Settled | PASS (TL-04 resolved) |
| Rejected opening posts nothing | early returns before fee | source-verified | Recoverable | PASS |
| Refinance reuses deterministic id, fee capitalised | `tools/finance.ts:478-511` | source-verified | Settled | PARTIAL (TL-06) |

**Gates:** Exposed/Reachable/Executed/Effective PASS; Settled PARTIAL.

**Findings:** TL-06 (Low) open; TL-04 (was Medium) **resolved**.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. TL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard. Post-remediation context: TL-02 — `credit.ts#lenderStandingTermFactor` is applied at `finance.ts#issueTermLoan` and `finance/lending-night.ts#interestAccrualNight`. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance.ts#issueTermLoan`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/credit.ts#creditDecision`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
