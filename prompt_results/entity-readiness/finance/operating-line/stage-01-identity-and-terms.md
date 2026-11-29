# Stage 1 — Identity and terms

**Entity:** `operating line` · **Verdict: Functional (OL-01 resolved)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `get_credit_status` (`tools/registry/finance.ts:938`) | source-verified |
| Registration / availability | `order: 27`, `domain: 'finance'`, `phase: '*'` (`:935-946`) | source-verified |
| Handler | `whatIf` gate + `ignoredArgs` (`:950,969,991-1022,1051`) | source-verified |
| Engine mutation | `creditDecision` (`credit.ts:215-273`); no state write in status | source-verified |
| Persisted state / invariants | `credit.ts#DEFAULT_PRIME_PCT:686`, `#EMERGENCY_MICRO_LOAN_CAP_CENTS:78` | source-verified |
| Observation / alert | `data` includes `primePct`, `rateBps`, `nextDue`, `ignoredArgs` (`:1044-1051`) | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Terms state-derived (prime 8.0, cap 500,000¢) | `credit.ts:686,78` | source-verified | Effective | PASS |
| Caller-forged flags cannot alter published decision | `finance.ts:991-1022,1051` | source-verified | Reachable | PASS (OL-01 resolved) |
| No shadow registration | `registry/index` single `get_credit_status` | source-verified | Exposed | PASS |

**Gates:** Exposed/Reachable/Executed/Effective/Observable/Settled/Repeatable PASS.

**Findings:** None open. OL-01 (was Medium) is **resolved** — all override keys gated in `whatIf` and echoed in `ignoredArgs`.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
