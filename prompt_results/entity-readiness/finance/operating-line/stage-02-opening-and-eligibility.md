# Stage 2 — Opening and eligibility

**Entity:** `operating line` · **Verdict: Functional (OL-04 resolved)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `request_credit` (`tools/registry/finance-credit.ts`) | source-verified |
| Registration / availability | finance domain, phase M/A/E | source-verified |
| Handler | eligibility screen + `creditDecision` (`finance-credit.ts`, `credit.ts:215-273`) | source-verified |
| Engine mutation | scheduled disbursement, guarantee fee (`finance-credit.ts:348-396`) | source-verified |
| Scheduler / Night caller | `settleDueCreditDisbursements` (`finance/lending-night.ts:89`) | source-verified |
| Persisted state / invariants | `programsState.applications` monotonic sequence (`:348-357`) | source-verified |
| Observation / alert | `CREDIT_DENIED` / `LEAD_TIME_EXCEEDS_HORIZON` codes (`:292-325`) | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Eligibility/collateral gate before cash | `finance-credit.ts` screen, `decision` | source-verified | Executed | PASS |
| Disbursement cannot land beyond day 365 | `finance-credit.ts:308-325` | source-verified | Effective | PASS (OL-04 resolved) |
| Fee posted only after horizon check | `:311-325` before `:365-396` | source-verified | Settled | PASS |
| Rejected opening posts nothing | early returns before fee ledger | source-verified | Recoverable | PASS |

**Gates:** all PASS.

**Findings:** None open. OL-04 (was Medium) is **resolved** — `LEAD_TIME_EXCEEDS_HORIZON` guard precedes fee posting.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
