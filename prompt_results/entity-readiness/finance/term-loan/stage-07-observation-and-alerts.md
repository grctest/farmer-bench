# Stage 7 — Observation and alerts

**Entity:** `term loan` · **Verdict: Functional (TL-01 resolved)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `get_credit_status` (`tools/registry/finance.ts:938`) | source-verified |
| Handler | state-derived flags + `whatIf` overrides (`:950-1030`) | source-verified |
| Observation payload | `primePct`, `rateBps`, `nextDue`, `ignoredArgs` (`:1044-1051`) | source-verified |
| Alert / next step | `enablingTool: 'request_credit'` (`:1050`) | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Observation discloses position terms and deadline | `tools/finance.ts:1044-1050` | source-verified | Observable | PASS |
| Forged flags ignored, not believed | `tools/finance.ts:1008-1022,1051` | source-verified | Reachable | PASS (TL-01 resolved) |
| Covenant/lien status disclosed | `get_lender_status`, `lender.ts` | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** None open. TL-01 (was Medium) **resolved**.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
