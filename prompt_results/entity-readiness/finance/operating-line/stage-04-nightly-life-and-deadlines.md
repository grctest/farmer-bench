# Stage 4 — Nightly life and deadlines

**Entity:** `operating line` · **Verdict: Functional (OL-04 resolved)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Scheduler / Night caller | `finance/lending-night.ts#interestAccrualNight:64-102`, `runTick` | source-verified |
| Engine mutation | `accrueInterest`, `accrueEmergencyMicroInterest`, cash sweep (`:85-100`) | source-verified |
| Disbursement settlement | `settleDueCreditDisbursements` (`:89`) | source-verified |
| Horizon guard | `finance-credit.ts:308-325` | source-verified |
| Persisted state / invariants | `programsState.funds`, `finance.debtCents`, ledger pairs | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Nightly accrual from prime+rating+step-up | `lending-night.ts:78-85` | source-verified | Executed | PASS |
| Cash sweep honours operating-line headroom | `:90-100` | source-verified | Effective | PASS |
| No post-horizon disbursement | `finance-credit.ts:308-325` | source-verified | Settled | PASS (OL-04 resolved) |

**Gates:** all PASS.

**Findings:** None open. OL-04 (was Medium) is **resolved**.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
