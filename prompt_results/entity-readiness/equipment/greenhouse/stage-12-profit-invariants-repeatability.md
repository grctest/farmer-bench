# Stage 12 — Profit, invariants and repeatability

**Entity:** `greenhouse` seam / protected structures · **Verdict: Partial (economics not verifiable)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified** / **committed-artifact**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Tick / year boundary | `tick.ts#runTick`, `observe.ts#buildObservation` | source-verified |
| Ledger | `ledger.ts#postLedgerEntry` | source-verified |
| Scoring | `scoring.ts#scoreFarmRun` | source-verified |
| Invariants | `invariants.ts#assertStateInvariants` | source-verified |
| Reference economics | `README.md:3-5` | committed-artifact |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Seam/crops/energy/receivables survive tick and year | `tick.ts`, `scoring.ts`, `invariants.ts` | source-verified | Durable | PASS |
| Guard paths fail safely | stage 11 | source-verified | Repeatable | PASS |
| Second-cycle climate/disease/beneficial memory | persisted state fields | source-verified | Durable | PASS (source) |
| Greenhouse profitability | `README.md:3-5` | committed-artifact | Economic | NOT VERIFIABLE |

**Gates:** technical support Partial (G2-01…04); economic viability NOT VERIFIABLE from source-only. No runtime season run; no seed/reference inference.

**Findings:** None open; economic evidence gap recorded, not a source defect.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
