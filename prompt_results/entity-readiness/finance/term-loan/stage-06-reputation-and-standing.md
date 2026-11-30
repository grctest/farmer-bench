# Stage 6 — Reputation and standing

**Entity:** `term loan` · **Verdict: Partial (TL-02 open)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Counterparty / multiplier | `reputation.ts#COUNTERPARTY:18`, `#reputationTermsMultiplier:112-114` | source-verified |
| Default memory | `credit.ts:490-500`, `applyCreditRatingEvent` | source-verified |
| Term pricing authority | `credit.ts#creditRateBps:677-683`; `lending-night.ts:78-84` | source-verified |
| Buyer-side callers | `buyer-standing.ts:115`, `elevator.ts:1193`, `consultation.ts:524` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Defaults remembered | `credit.ts:490-500` | source-verified | Durable | PASS |
| Terms multiplier changes buyer terms | `buyer-standing.ts`, `elevator.ts` | source-verified | Effective | PASS |
| Terms multiplier changes term rate | `credit.ts:677`, `lending-night.ts:78-84` | source-verified | Effective | FAIL (TL-02) |

**Gates:** Exposed/Reachable/Executed/Observable/Settled PASS; Effective PARTIAL.

**Findings:** TL-02 (Medium) open — standing does not widen the term rate.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. TL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard. Post-remediation context: TL-02 — `credit.ts#lenderStandingTermFactor` is applied at `finance.ts#issueTermLoan` and `finance/lending-night.ts#interestAccrualNight`. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance.ts#issueTermLoan`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/credit.ts#creditDecision`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
