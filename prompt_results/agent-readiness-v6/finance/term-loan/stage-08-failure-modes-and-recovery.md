# Stage 8 — Failure modes and recovery

**Entity:** `term loan` · **Verdict: Partial (TL-03/TL-04 resolved; TL-06 open)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Failure | Guard / code | Class | Non-destructive? | Result |
|---|---|---|---|---|
| Insufficient cash | `INSUFFICIENT_FUNDS` + enabling tool | source-verified | yes | PASS |
| Ineligible collateral | `CREDIT_DENIED` | source-verified | yes | PASS |
| Caller-forged flags | `ignoredArgs` (`tools/finance.ts:1008-1022`) | source-verified | yes | PASS (TL-01 resolved) |
| Fractional amount | `VALIDATION_ERROR` / `ToolInputError` | source-verified | yes | PASS (TL-03 resolved) |
| Post-horizon disbursement | `LEAD_TIME_EXCEEDS_HORIZON` (`finance-credit.ts:308-325`) | source-verified | yes | PASS (TL-04 resolved) |
| Defaulted loan refinance | `VALIDATION_ERROR` (`tools/finance.ts:465-471`) | source-verified | yes | PASS |
| Repeat refinance / hidden cumulative fee | no duplicate-id guard (`tools/finance.ts:478-511`) | source-verified | partial | PARTIAL (TL-06) |
| Blocked sale (lien) | `lender.ts` lien gate | source-verified | yes | PASS |

**Gates:** Reachable/Executed/Observable/Recoverable PASS; Settled PARTIAL.

**Findings:** TL-06 (Low) open; TL-03 and TL-04 (was Medium) **resolved**. No cash mint on any failure path.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
