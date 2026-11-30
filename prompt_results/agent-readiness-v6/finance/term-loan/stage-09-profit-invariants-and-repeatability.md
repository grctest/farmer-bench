# Stage 9 — Profit, invariants and repeatability

**Entity:** `term loan` · **Verdict: Partial (TL-05 open)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified** / **committed-artifact**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Cash flows / settlement | `finance.ts`, `finance/lending-night.ts`, `ledger.ts#postLedgerEntry` | source-verified |
| NAV | `scoring.ts#computeNav` (term liabilities) | source-verified |
| Invariants | `invariants.ts#assertStateInvariants` | source-verified |
| Tick / year boundary | `tick.ts#runTick` | source-verified |
| Reference economics | `README.md:3-5` | committed-artifact |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Ledger balanced across flows | `ledger.ts` | source-verified | Settled | PASS |
| Debt/NAV survive tick and year | `scoring.ts`, `tick.ts` | source-verified | Durable | PASS |
| Guard paths fail safely | stages 2/3/4/8 | source-verified | Repeatable | PASS (TL-06 partial) |
| Per-entity interest figure published | `README.md:3-5` | committed-artifact | Economic | NOT VERIFIABLE (TL-05) |

**Gates:** technical Repeatable/Durable PASS; economic NOT VERIFIABLE.

**Findings:** TL-05 (Medium) open; TL-06 (Low) tracked at stages 2/3/8. No runtime season run; no instrument profit claim.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
