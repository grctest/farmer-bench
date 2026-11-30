# Stage 6 — Reputation and standing

**Entity:** `operating line` · **Verdict: Partial (OL-02 open)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Counterparty / multiplier | `reputation.ts#COUNTERPARTY:18`, `#reputationTermsMultiplier:112-114` | source-verified |
| Default memory | `credit.ts:490-500` (`recordDefaultReputation`), `applyCreditRatingEvent` | source-verified |
| Rate authority | `credit.ts#creditRateBps:677-683`; `lending-night.ts:78-84` | source-verified |
| Buyer-side callers | `buyer-standing.ts:115`, `elevator.ts:1193`, `consultation.ts:524` | source-verified |
| Observation | `observe-views.ts` reputation multipliers | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Defaults remembered | `credit.ts:490-500` | source-verified | Durable | PASS |
| Terms multiplier changes buyer terms | `buyer-standing.ts:115`, `elevator.ts:1193` | source-verified | Effective | PASS |
| Terms multiplier changes operating-line rate | `credit.ts:677`, `lending-night.ts:78-84` | source-verified | Effective | FAIL (OL-02) |

**Gates:** Exposed/Reachable/Executed/Observable/Settled PASS; Effective PARTIAL.

**Findings:** OL-02 (Medium) open — standing does not widen the draw rate.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
