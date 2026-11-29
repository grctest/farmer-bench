# Stage 14 — Profit, invariants and repeatability

**Entity:** `flower_cutter` · **Verdict: Partial (FC-06)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified** / **committed-artifact**.

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Condition/hours/service/cut/grade persist | `tick.ts#runTick`, `invariants.ts` | source-verified | Durable | PASS |
| Guard paths fail safely | stage 13 | source-verified | Repeatable | PASS (FC-01 partial) |
| Ledger balanced / NAV correct | `ledger.ts`, `scoring.ts` | source-verified | Settled | PASS |
| Fixed-seed cutter margin published | `README.md:3-5` | committed-artifact | Economic | NOT VERIFIABLE (FC-06) |

**Gates:** technical support Partial (FC-01…FC-05); economic viability NOT VERIFIABLE from source-only. No runtime season run; no reference/seed inference.

**Findings:** FC-06 (Medium). **Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
