# Stage 1 — Identity and terms

**Entity:** `term loan` · **Verdict: Functional (TL-01 resolved)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `get_credit_status` (`tools/registry/finance.ts:938`) | source-verified |
| Registration / availability | `order: 27`, `domain: 'finance'`, `phase: '*'` | source-verified |
| Handler | `whatIf` gate + `ignoredArgs` (`:950,991-1022,1051`) | source-verified |
| Engine mutation | none in status; `issueTermLoan` terms validation in `finance.ts` | source-verified |
| Persisted state / invariants | `finance.termLoans`, `lender.ts` covenant constants | source-verified |
| Observation / alert | `primePct`, `rateBps`, `nextDue`, `ignoredArgs` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Terms state-derived, not caller label | `finance.ts#issueTermLoan`; `credit.ts:686` | source-verified | Effective | PASS |
| Forged flags cannot alter published decision | `tools/finance.ts:1008-1022,1051` | source-verified | Reachable | PASS (TL-01 resolved) |
| No shadow registration | single `get_credit_status` | source-verified | Exposed | PASS |

**Gates:** all PASS.

**Findings:** None open. TL-01 (was Medium) is **resolved**.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. TL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard. Post-remediation context: TL-02 — `credit.ts#lenderStandingTermFactor` is applied at `finance.ts#issueTermLoan` and `finance/lending-night.ts#interestAccrualNight`. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance.ts#issueTermLoan`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/credit.ts#creditDecision`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
